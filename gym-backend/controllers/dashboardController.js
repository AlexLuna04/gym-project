// controllers/dashboardController.js
// Dashboard usando las vistas del compañero

const db = require('../config/db');

// GET /api/dashboard/admin
const dashboardAdmin = async (req, res) => {
    try {
        const [[{ total_clientes }]]     = await db.query('SELECT COUNT(*) AS total_clientes FROM ucliente');
        const [[{ total_entrenadores }]] = await db.query('SELECT COUNT(*) AS total_entrenadores FROM uentrenador');
        const [[{ total_clases }]]       = await db.query('SELECT COUNT(*) AS total_clases FROM clase_programada');
        const [[{ ingresos_total }]]     = await db.query('SELECT COALESCE(SUM(monto),0) AS ingresos_total FROM fpago');

        // Vistas del compañero
        const [clases_populares]    = await db.query('SELECT * FROM vista_clases_populares LIMIT 5');
        const [membresias_populares]= await db.query('SELECT * FROM vista_membresias_populares');
        const [clientes_activos]    = await db.query('SELECT * FROM vista_clientes_activos LIMIT 5');
        const [entrenadores_activos]= await db.query('SELECT * FROM vista_entrenadores_activos');
        const [pendientes_pago]     = await db.query(`
            SELECT COUNT(*) AS total FROM suscripcion WHERE estado = 'pendiente pago'
        `);

        res.json({
            resumen: {
                total_clientes,
                total_entrenadores,
                total_clases,
                ingresos_total,
                pendientes_pago: pendientes_pago[0].total
            },
            clases_populares,
            membresias_populares,
            clientes_activos,
            entrenadores_activos
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al cargar dashboard.' });
    }
};

// GET /api/dashboard/entrenador
const dashboardEntrenador = async (req, res) => {
    const id_entrenador = req.usuario.id;
    try {
        // Mis clases programadas
        const [mis_clases] = await db.query(`
            SELECT cp.id_clase, cp.id_sala, cp.dias_clase, cp.hora_clase, cp.capacidad,
                   c.nombre_clase, c.especialidad_clase, s.nombre_sala,
                   COUNT(i.id_cliente) AS inscritos
            FROM clase_programada cp
            JOIN clase c ON cp.id_clase = c.id_clase
            JOIN sala  s ON cp.id_sala  = s.id_sala
            LEFT JOIN inscripcion i
                ON  cp.id_clase   = i.id_clase
                AND cp.id_sala    = i.id_sala
                AND cp.dias_clase = i.dias_clase
                AND cp.hora_clase = i.hora_clase
                AND i.estado_inscripcion = 'inscrito'
            WHERE cp.id_entrenador = ?
            GROUP BY cp.id_clase, cp.id_sala, cp.dias_clase, cp.hora_clase
            ORDER BY cp.dias_clase, cp.hora_clase
        `, [id_entrenador]);

        // Mis rutinas
        const [mis_rutinas] = await db.query(`
            SELECT r.id_rutina, r.nombre_rutina, r.descripcion_rutina,
                   COUNT(uc.id_cliente) AS clientes_asignados
            FROM rutinas r
            LEFT JOIN ucliente uc ON uc.id_rutina = r.id_rutina
            WHERE r.id_entrenador = ?
            GROUP BY r.id_rutina
        `, [id_entrenador]);

        res.json({ mis_clases, mis_rutinas });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al cargar dashboard del entrenador.' });
    }
};

module.exports = { dashboardAdmin, dashboardEntrenador };
