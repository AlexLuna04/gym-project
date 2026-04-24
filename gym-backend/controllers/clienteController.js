// controllers/clienteController.js
// Usa vistas y stored procedures del compañero

const db = require('../config/db');

// GET /api/clientes  — usa vista_clientes_activos (admin/entrenador)
const getClientes = async (req, res) => {
    try {
        // La vista ya ordena por total_clases DESC
        const [rows] = await db.query(`
            SELECT uc.id_cliente, uc.nombre, uc.apellido, uc.correo, uc.objetivo,
                   va.total_clases
            FROM ucliente uc
            LEFT JOIN vista_clientes_activos va ON CONCAT(uc.nombre, uc.apellido) = CONCAT(va.nombre, va.apellido)
            ORDER BY uc.nombre
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al obtener clientes.' });
    }
};

// GET /api/clientes/:id
const getClientePorId = async (req, res) => {
    const { id } = req.params;
    const usuario = req.usuario;
    if (usuario.rol === 'cliente' && usuario.id !== parseInt(id))
        return res.status(403).json({ error: 'Solo puedes ver tu propio perfil.' });
    try {
        const [rows] = await db.query(
            'SELECT id_cliente, nombre, apellido, correo, objetivo, fecha_nacimiento FROM ucliente WHERE id_cliente = ?',
            [id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Cliente no encontrado.' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener cliente.' });
    }
};

// GET /api/clientes/:id/membresia  — usa vista_cliente_membresia_activa
const getMembresiaActiva = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query(
            'SELECT * FROM vista_cliente_membresia_activa WHERE id_cliente = ?',
            [id]
        );
        res.json(rows); // puede ser array vacío si no tiene activa
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener membresía.' });
    }
};

// GET /api/clientes/:id/historial-clases  — usa vista_cliente_historial_clases
const getHistorialClases = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query(
            'SELECT * FROM vista_cliente_historial_clases WHERE id_cliente = ?',
            [id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener historial de clases.' });
    }
};

// GET /api/clientes/:id/rutina  — usa vista_cliente_rutina
const getRutinaCliente = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query(
            'SELECT * FROM vista_cliente_rutina WHERE id_cliente = ?',
            [id]
        );
        if (rows.length === 0) return res.json(null);
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener rutina.' });
    }
};

// GET /api/clientes/:id/top-clases  — usa vista_cliente_top_clases
const getTopClasesCliente = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query(
            'SELECT * FROM vista_cliente_top_clases WHERE id_cliente = ? ORDER BY veces_inscrito DESC',
            [id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener top clases.' });
    }
};

// PUT /api/clientes/:id/objetivo  — usa sp_ActualizarObjetivo
const actualizarObjetivo = async (req, res) => {
    const { id } = req.params;
    const { objetivo } = req.body;
    if (!objetivo) return res.status(400).json({ error: 'El objetivo es requerido.' });
    try {
        await db.query('CALL sp_ActualizarObjetivo(?, ?)', [id, objetivo]);
        res.json({ mensaje: 'Objetivo actualizado.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al actualizar objetivo.' });
    }
};

// PUT /api/clientes/:id/password  — usa sp_ActualizarPassword
const actualizarPassword = async (req, res) => {
    const { id } = req.params;
    const { password } = req.body;
    if (!password) return res.status(400).json({ error: 'La contraseña es requerida.' });
    try {
        const hash = await require('bcryptjs').hash(password, 10);
        await db.query('CALL sp_ActualizarPassword(?, ?)', [id, hash]);
        res.json({ mensaje: 'Contraseña actualizada.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al actualizar contraseña.' });
    }
};

// PUT /api/clientes/:id/rutina  — usa sp_ActualizarRutinaPorNombre
const actualizarRutina = async (req, res) => {
    const { id } = req.params;
    const { nombre_rutina } = req.body;
    if (!nombre_rutina) return res.status(400).json({ error: 'nombre_rutina requerido.' });
    try {
        await db.query('CALL sp_ActualizarRutinaPorNombre(?, ?)', [id, nombre_rutina]);
        res.json({ mensaje: 'Rutina asignada.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al actualizar rutina.' });
    }
};

// DELETE /api/clientes/:id  — usa sp_EliminarCliente (admin)
const eliminarCliente = async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('CALL sp_EliminarCliente(?)', [id]);
        res.json({ mensaje: 'Cliente eliminado.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar cliente.' });
    }
};

module.exports = {
    getClientes, getClientePorId,
    getMembresiaActiva, getHistorialClases, getRutinaCliente, getTopClasesCliente,
    actualizarObjetivo, actualizarPassword, actualizarRutina,
    eliminarCliente
};
