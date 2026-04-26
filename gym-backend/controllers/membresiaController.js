// controllers/membresiaController.js
// Membresías (fmembresia), suscripciones y pagos (fpago)
// Usa stored procedures y vistas del compañero

const db = require('../config/db');

// ─── MEMBRESÍAS ───────────────────────────────────────────────────────────────

// GET /api/membresias  — incluye id_membresia para que el cliente pueda solicitarlas
// Usa la tabla directa porque vista_membresias_disponibles no incluye el id
const getMembresias = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT id_membresia, nombre_membresia, precio_membresia, duracion_dias FROM fmembresia ORDER BY precio_membresia'
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener membresías.' });
    }
};

// GET /api/membresias/populares  — usa vista_membresias_populares
const getMembresiasPopulares = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM vista_membresias_populares');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener membresías populares.' });
    }
};

// POST /api/membresias  — usa sp_InsertarMembresia (admin)
const crearMembresia = async (req, res) => {
    const { id_membresia, nombre_membresia, precio_membresia, duracion_dias } = req.body;
    if (!id_membresia || !nombre_membresia || !precio_membresia || !duracion_dias)
        return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
    try {
        await db.query('CALL sp_InsertarMembresia(?, ?, ?, ?)',
            [id_membresia, nombre_membresia, precio_membresia, duracion_dias]);
        res.status(201).json({ mensaje: 'Membresía creada.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.sqlMessage || 'Error al crear membresía.' });
    }
};

// PUT /api/membresias/:id/precio  — usa sp_ActualizarPrecioMembresia (admin)
const actualizarPrecio = async (req, res) => {
    const { precio_membresia } = req.body;
    if (!precio_membresia) return res.status(400).json({ error: 'precio_membresia requerido.' });
    try {
        await db.query('CALL sp_ActualizarPrecioMembresia(?, ?)', [req.params.id, precio_membresia]);
        res.json({ mensaje: 'Precio actualizado.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al actualizar precio.' });
    }
};

// DELETE /api/membresias/:id  — usa sp_EliminarMembresia (admin)
const eliminarMembresia = async (req, res) => {
    try {
        await db.query('CALL sp_EliminarMembresia(?)', [req.params.id]);
        res.json({ mensaje: 'Membresía eliminada.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al eliminar membresía.' });
    }
};

// ─── SUSCRIPCIONES ────────────────────────────────────────────────────────────

// POST /api/suscripciones/solicitar  — usa sp_SolicitarNuevaSuscripcion (cliente)
// Crea suscripción en estado "pendiente pago"
const solicitarSuscripcion = async (req, res) => {
    const id_cliente = req.usuario.id;
    const { id_membresia, fecha_inicio, fecha_fin } = req.body;
    if (!id_membresia || !fecha_inicio || !fecha_fin)
        return res.status(400).json({ error: 'Faltan datos.' });
    try {
        await db.query('CALL sp_SolicitarNuevaSuscripcion(?, ?, ?, ?)',
            [id_cliente, id_membresia, fecha_inicio, fecha_fin]);
        res.status(201).json({ mensaje: 'Solicitud de membresía enviada. Pendiente de pago.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.sqlMessage || 'Error al solicitar membresía.' });
    }
};

// PUT /api/suscripciones/activar  — usa sp_ActivarSuscripcion (admin)
// Activa una suscripción que estaba en "pendiente pago"
const activarSuscripcion = async (req, res) => {
    const { id_cliente, id_membresia } = req.body;
    if (!id_cliente || !id_membresia) return res.status(400).json({ error: 'Faltan datos.' });
    try {
        await db.query('CALL sp_ActivarSuscripcion(?, ?)', [id_cliente, id_membresia]);
        res.json({ mensaje: 'Suscripción activada.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al activar suscripción.' });
    }
};

// PUT /api/suscripciones/cancelar  — usa sp_CancelarSuscripcionAntigua (admin)
const cancelarSuscripcion = async (req, res) => {
    const { id_cliente, id_membresia } = req.body;
    try {
        await db.query('CALL sp_CancelarSuscripcionAntigua(?, ?)', [id_cliente, id_membresia]);
        res.json({ mensaje: 'Suscripción cancelada.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al cancelar suscripción.' });
    }
};

// PUT /api/suscripciones/expirar  — usa sp_ExpirarSuscripcion (admin)
// Marca como "vencido" todas las que pasaron fecha_fin
const expirarSuscripciones = async (req, res) => {
    try {
        await db.query('CALL sp_ExpirarSuscripcion()');
        res.json({ mensaje: 'Suscripciones vencidas actualizadas.' });
    } catch (err) {
        res.status(500).json({ error: 'Error al expirar suscripciones.' });
    }
};

// GET /api/suscripciones/pendientes  — ver las que esperan pago (admin)
const getSuscripcionesPendientes = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT s.id_cliente, s.id_membresia,
                   CONCAT(uc.nombre,' ',uc.apellido) AS cliente,
                   m.nombre_membresia, m.precio_membresia,
                   s.fecha_inicio, s.fecha_fin, s.estado
            FROM suscripcion s
            JOIN ucliente   uc ON s.id_cliente  = uc.id_cliente
            JOIN fmembresia m  ON s.id_membresia = m.id_membresia
            WHERE s.estado = 'pendiente pago'
            ORDER BY s.fecha_inicio
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener pendientes.' });
    }
};

// ─── PAGOS ────────────────────────────────────────────────────────────────────

// POST /api/pagos  — usa sp_InsertarPago (admin)
// El id_pago se genera automáticamente con MAX(id_pago)+1
// La FK de fpago requiere que la suscripción ya exista (activa o pendiente)
const registrarPago = async (req, res) => {
    const { monto, fecha_pago, id_cliente, id_membresia } = req.body;
    if (!monto || !id_cliente || !id_membresia)
        return res.status(400).json({ error: 'Faltan datos del pago.' });
    try {
        // Calcular próximo id_pago (sp_InsertarPago lo requiere manual)
        const [[{ next_id }]] = await db.query('SELECT COALESCE(MAX(id_pago), 0) + 1 AS next_id FROM fpago');
        await db.query('CALL sp_InsertarPago(?, ?, ?, ?, ?)',
            [next_id, monto, fecha_pago || new Date().toISOString().slice(0,10), id_cliente, id_membresia]);
        res.status(201).json({ mensaje: 'Pago registrado.', id_pago: next_id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.sqlMessage || 'Error al registrar pago.' });
    }
};

// GET /api/pagos  — historial de pagos (admin)
const getPagos = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT fp.id_pago, fp.monto, fp.fecha_pago,
                   CONCAT(uc.nombre,' ',uc.apellido) AS cliente,
                   m.nombre_membresia
            FROM fpago fp
            JOIN ucliente   uc ON fp.id_cliente  = uc.id_cliente
            JOIN fmembresia m  ON fp.id_membresia = m.id_membresia
            ORDER BY fp.fecha_pago DESC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Error al obtener pagos.' });
    }
};

module.exports = {
    getMembresias, getMembresiasPopulares, crearMembresia, actualizarPrecio, eliminarMembresia,
    solicitarSuscripcion, activarSuscripcion, cancelarSuscripcion, expirarSuscripciones, getSuscripcionesPendientes,
    registrarPago, getPagos
};
