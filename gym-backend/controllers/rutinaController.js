// controllers/rutinaController.js
// Rutinas, entrenadores, salas y equipos

const db = require('../config/db');

// ─── RUTINAS ──────────────────────────────────────────────────────────────────

// GET /api/rutinas
const getRutinas = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.id_rutina, r.nombre_rutina, r.descripcion_rutina,
                   CONCAT(e.nombre,' ',e.apellido) AS entrenador
            FROM rutinas r
            JOIN uentrenador e ON r.id_entrenador = e.id_entrenador
            ORDER BY r.nombre_rutina
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener rutinas.' });
    }
};

// POST /api/rutinas  — usa sp_InsertarRutina (entrenador/admin)
const crearRutina = async (req, res) => {
    const { id_rutina, nombre_rutina, descripcion_rutina, id_entrenador } = req.body;
    // Si es entrenador, usa su propio id
    const ide = req.usuario.rol === 'entrenador' ? req.usuario.id : id_entrenador;
    if (!id_rutina || !nombre_rutina || !ide)
        return res.status(400).json({ error: 'id_rutina, nombre_rutina e id_entrenador son obligatorios.' });
    try {
        await db.query('CALL sp_InsertarRutina(?, ?, ?, ?)',
            [id_rutina, nombre_rutina, descripcion_rutina || null, ide]);
        res.status(201).json({ mensaje: 'Rutina creada.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.sqlMessage || 'Error al crear rutina.' });
    }
};

// DELETE /api/rutinas/:id  — usa sp_EliminarRutina (admin)
const eliminarRutina = async (req, res) => {
    try {
        await db.query('CALL sp_EliminarRutina(?)', [req.params.id]);
        res.json({ mensaje: 'Rutina eliminada.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar rutina.' });
    }
};

// ─── ENTRENADORES ─────────────────────────────────────────────────────────────

// GET /api/entrenadores  — usa vista_entrenadores_activos
const getEntrenadores = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT e.id_entrenador, e.nombre, e.apellido, e.correo, e.especialidad,
                   ve.clases_asignadas
            FROM uentrenador e
            LEFT JOIN vista_entrenadores_activos ve
                ON CONCAT(e.nombre, e.apellido) = CONCAT(ve.nombre, ve.apellido)
            ORDER BY e.nombre
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener entrenadores.' });
    }
};

// DELETE /api/entrenadores/:id  — usa sp_EliminarEntrenador (admin)
const eliminarEntrenador = async (req, res) => {
    try {
        await db.query('CALL sp_EliminarEntrenador(?)', [req.params.id]);
        res.json({ mensaje: 'Entrenador eliminado.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar entrenador.' });
    }
};

// ─── SALAS ────────────────────────────────────────────────────────────────────

// GET /api/salas
const getSalas = async (req, res) => {
    try {
        const [salas] = await db.query('SELECT * FROM sala');
        for (const s of salas) {
            const [equipos] = await db.query('SELECT * FROM equipo WHERE id_sala = ?', [s.id_sala]);
            s.equipos = equipos;
        }
        res.json(salas);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener salas.' });
    }
};

// POST /api/salas  — usa sp_InsertarSala (admin)
const crearSala = async (req, res) => {
    const { id_sala, nombre_sala, ubicacion } = req.body;
    if (!id_sala || !nombre_sala) return res.status(400).json({ error: 'id_sala y nombre_sala requeridos.' });
    try {
        await db.query('CALL sp_InsertarSala(?, ?, ?)', [id_sala, nombre_sala, ubicacion || null]);
        res.status(201).json({ mensaje: 'Sala creada.' });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || 'Error al crear sala.' });
    }
};

// DELETE /api/salas/:id  — usa sp_EliminarSala (admin)
const eliminarSala = async (req, res) => {
    try {
        await db.query('CALL sp_EliminarSala(?)', [req.params.id]);
        res.json({ mensaje: 'Sala eliminada.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar sala.' });
    }
};

// ─── EQUIPOS ──────────────────────────────────────────────────────────────────

// POST /api/equipos  — usa sp_InsertarEquipo (admin)
// El id_equipo se calcula automáticamente
const crearEquipo = async (req, res) => {
    const { nombre_maquina, marca, fecha_mantenimiento, id_sala } = req.body;
    if (!nombre_maquina || !id_sala)
        return res.status(400).json({ error: 'nombre_maquina e id_sala requeridos.' });
    try {
        const [[{ next_id }]] = await db.query('SELECT COALESCE(MAX(id_equipo), 0) + 1 AS next_id FROM equipo');
        await db.query('CALL sp_InsertarEquipo(?, ?, ?, ?, ?)',
            [next_id, nombre_maquina, marca || null, fecha_mantenimiento || null, id_sala]);
        res.status(201).json({ mensaje: 'Equipo agregado.', id_equipo: next_id });
    } catch (err) {
        res.status(500).json({ error: err.sqlMessage || 'Error al agregar equipo.' });
    }
};

// PUT /api/equipos/:id/mantenimiento  — usa sp_ActualizarMantenimientoEquipo
const actualizarMantenimiento = async (req, res) => {
    try {
        await db.query('CALL sp_ActualizarMantenimientoEquipo(?)', [req.params.id]);
        res.json({ mensaje: 'Fecha de mantenimiento actualizada a hoy.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al actualizar mantenimiento.' });
    }
};

// DELETE /api/equipos/:id  — usa sp_EliminarEquipo (admin)
const eliminarEquipo = async (req, res) => {
    try {
        await db.query('CALL sp_EliminarEquipo(?)', [req.params.id]);
        res.json({ mensaje: 'Equipo eliminado.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar equipo.' });
    }
};

module.exports = {
    getRutinas, crearRutina, eliminarRutina,
    getEntrenadores, eliminarEntrenador,
    getSalas, crearSala, eliminarSala,
    crearEquipo, actualizarMantenimiento, eliminarEquipo
};
