// controllers/claseController.js
// Clases programadas con PK compuesta (id_clase, id_sala, dias_clase, hora_clase)
// Inscripción y asistencia — respetan los 3 triggers del compañero

const db = require('../config/db');

// ─── CLASES (plantillas) ──────────────────────────────────────────────────────

// GET /api/clases
const getClases = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM clase ORDER BY nombre_clase');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener clases.' });
    }
};

// POST /api/clases  — usa sp_InsertarClase (admin)
const crearClase = async (req, res) => {
    const { id_clase, nombre_clase, especialidad_clase } = req.body;
    if (!id_clase || !nombre_clase) return res.status(400).json({ error: 'id_clase y nombre_clase son obligatorios.' });
    try {
        await db.query('CALL sp_InsertarClase(?, ?, ?)', [id_clase, nombre_clase, especialidad_clase || null]);
        res.status(201).json({ mensaje: 'Clase creada.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.sqlMessage || 'Error al crear clase.' });
    }
};

// DELETE /api/clases/:id  — usa sp_EliminarClase (admin)
const eliminarClase = async (req, res) => {
    try {
        await db.query('CALL sp_EliminarClase(?)', [req.params.id]);
        res.json({ mensaje: 'Clase eliminada.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar clase.' });
    }
};

// ─── CLASES PROGRAMADAS ───────────────────────────────────────────────────────

// GET /api/clases/programadas  — vista enriquecida con nombre de clase, sala, entrenador
const getClasesProgramadas = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                cp.id_clase, cp.id_sala, cp.dias_clase, cp.hora_clase,
                cp.capacidad, cp.id_entrenador,
                c.nombre_clase, c.especialidad_clase,
                s.nombre_sala,
                CONCAT(e.nombre, ' ', e.apellido) AS entrenador,
                COUNT(i.id_cliente) AS inscritos
            FROM clase_programada cp
            JOIN clase       c ON cp.id_clase      = c.id_clase
            JOIN sala        s ON cp.id_sala        = s.id_sala
            JOIN uentrenador e ON cp.id_entrenador  = e.id_entrenador
            LEFT JOIN inscripcion i
                ON  cp.id_clase    = i.id_clase
                AND cp.id_sala     = i.id_sala
                AND cp.dias_clase  = i.dias_clase
                AND cp.hora_clase  = i.hora_clase
                AND i.estado_inscripcion = 'inscrito'
            GROUP BY cp.id_clase, cp.id_sala, cp.dias_clase, cp.hora_clase
            ORDER BY cp.dias_clase, cp.hora_clase
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al obtener clases programadas.' });
    }
};

// POST /api/clases/programadas  — usa sp_InsertarClaseProgramada
// El trigger tg_ValidarChoqueHorarioEntrenador se dispara automáticamente en MySQL
const crearClaseProgramada = async (req, res) => {
    const { id_clase, id_sala, dias_clase, hora_clase, capacidad, id_entrenador } = req.body;
    if (!id_clase || !id_sala || !dias_clase || !hora_clase || !id_entrenador)
        return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
    try {
        await db.query('CALL sp_InsertarClaseProgramada(?, ?, ?, ?, ?, ?)',
            [id_clase, id_sala, dias_clase, hora_clase, capacidad || 25, id_entrenador]);
        res.status(201).json({ mensaje: 'Clase programada creada.' });
    } catch (err) {
        console.error(err);
        // El trigger devuelve un mensaje legible cuando hay conflicto de horario
        res.status(409).json({ error: err.sqlMessage || 'Error al crear clase programada.' });
    }
};

// DELETE /api/clases/programadas  — usa sp_EliminarClaseProgramada (admin)
const eliminarClaseProgramada = async (req, res) => {
    const { id_clase, id_sala, dias_clase, hora_clase } = req.body;
    try {
        await db.query('CALL sp_EliminarClaseProgramada(?, ?, ?, ?)',
            [id_clase, id_sala, dias_clase, hora_clase]);
        res.json({ mensaje: 'Clase programada eliminada.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar clase programada.' });
    }
};

// ─── INSCRIPCIONES ────────────────────────────────────────────────────────────

// POST /api/inscripciones  — usa sp_InscribirseClase (cliente)
// Triggers activos:
//   tg_ValidarCapacidadClase       → max 25 inscritos
//   tg_ValidarSuscripcionParaInscripcion → necesita membresía activa
const inscribirse = async (req, res) => {
    const { id_sala, id_clase, dias_clase, hora_clase } = req.body;
    const id_cliente = req.usuario.id;

    // Log para diagnóstico
    console.log('📋 Inscripción recibida:', { id_cliente, id_sala, id_clase, dias_clase, hora_clase });

    if (!id_sala || !id_clase || !dias_clase || !hora_clase)
        return res.status(400).json({ error: 'Faltan datos de la clase.' });

    try {
        // Verificar suscripción antes de llamar al SP (para diagnóstico)
        const [suscr] = await db.query(
            `SELECT estado, fecha_inicio, fecha_fin FROM suscripcion
             WHERE id_cliente = ? AND estado = 'activo'
               AND CURDATE() BETWEEN fecha_inicio AND fecha_fin`,
            [id_cliente]
        );
        console.log('🎫 Suscripción activa encontrada:', suscr);

        await db.query('CALL sp_InscribirseClase(?, ?, ?, ?, ?)',
            [id_cliente, id_sala, id_clase, dias_clase, hora_clase]);

        console.log('✅ Inscripción exitosa');
        res.status(201).json({ mensaje: 'Inscripción exitosa.' });
    } catch (err) {
        console.error('❌ Error inscripción:', err.sqlMessage || err.message);
        res.status(409).json({ error: err.sqlMessage || 'Error al inscribirse.' });
    }
};

// GET /api/inscripciones/mis-clases  — clases del cliente logueado
const misClases = async (req, res) => {
    const id_cliente = req.usuario.id;
    try {
        const [rows] = await db.query(
            'SELECT * FROM vista_cliente_historial_clases WHERE id_cliente = ?',
            [id_cliente]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener tus clases.' });
    }
};

// PUT /api/inscripciones/cancelar  — usa sp_CancelarInscripcion (cliente)
const cancelarInscripcion = async (req, res) => {
    const { id_sala, id_clase, dias_clase, hora_clase } = req.body;
    const id_cliente = req.usuario.id;
    try {
        await db.query('CALL sp_CancelarInscripcion(?, ?, ?, ?, ?)',
            [id_cliente, id_sala, id_clase, dias_clase, hora_clase]);
        res.json({ mensaje: 'Inscripción cancelada.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al cancelar inscripción.' });
    }
};

// ─── ASISTENCIA ───────────────────────────────────────────────────────────────

// POST /api/asistencia  — registrar asistencia (entrenador/admin)
// Primero intenta actualizar; si no existe fila, inserta una nueva
const marcarAsistencia = async (req, res) => {
    const { id_cliente, id_clase, id_sala, dias_clase, hora_clase, asistio, fecha_clase } = req.body;
    const fecha = fecha_clase || new Date().toISOString().slice(0, 10);
    const valor = asistio ? 1 : 0;
    try {
        // Buscar si ya existe un registro para este cliente+clase+fecha
        const [existe] = await db.query(
            `SELECT id_asistencia FROM asistencia
             WHERE id_cliente = ? AND id_clase = ? AND id_sala = ?
               AND dias_clase = ? AND hora_clase = ? AND fecha_clase = ?`,
            [id_cliente, id_clase, id_sala, dias_clase, hora_clase, fecha]
        );

        if (existe.length > 0) {
            // Ya existe → actualizar
            await db.query(
                'UPDATE asistencia SET asistio = ? WHERE id_asistencia = ?',
                [valor, existe[0].id_asistencia]
            );
        } else {
            // No existe → insertar
            await db.query(
                `INSERT INTO asistencia (asistio, fecha_clase, id_cliente, id_clase, id_sala, dias_clase, hora_clase)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [valor, fecha, id_cliente, id_clase, id_sala, dias_clase, hora_clase]
            );
        }
        res.json({ mensaje: 'Asistencia registrada.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al registrar asistencia.' });
    }
};

// GET /api/asistencia/clase  — listar inscritos de una clase programada (entrenador)
const getInscritosPorClase = async (req, res) => {
    const { id_clase, id_sala, dias_clase, hora_clase } = req.query;
    try {
        const [rows] = await db.query(`
            SELECT uc.id_cliente, uc.nombre, uc.apellido, i.estado_inscripcion,
                   a.asistio, a.fecha_clase
            FROM inscripcion i
            JOIN ucliente uc ON i.id_cliente = uc.id_cliente
            LEFT JOIN asistencia a
                ON  a.id_cliente  = i.id_cliente
                AND a.id_clase    = i.id_clase
                AND a.id_sala     = i.id_sala
                AND a.dias_clase  = i.dias_clase
                AND a.hora_clase  = i.hora_clase
            WHERE i.id_clase   = ? AND i.id_sala    = ?
              AND i.dias_clase = ? AND i.hora_clase = ?
            ORDER BY uc.nombre
        `, [id_clase, id_sala, dias_clase, hora_clase]);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al obtener inscritos.' });
    }
};

module.exports = {
    getClases, crearClase, eliminarClase,
    getClasesProgramadas, crearClaseProgramada, eliminarClaseProgramada,
    inscribirse, misClases, cancelarInscripcion,
    marcarAsistencia, getInscritosPorClase
};
