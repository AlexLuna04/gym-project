// controllers/authController.js
// Login unificado: clientes -> ucliente | entrenadores/admin -> usuario_app

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const db     = require('../config/db');
require('dotenv').config();

// ─── REGISTRO CLIENTE ─────────────────────────────────────────────────────────
// POST /api/auth/registro
const registro = async (req, res) => {
    const { nombre, apellido, correo, password, objetivo, fecha_nacimiento } = req.body;
    if (!nombre || !apellido || !correo || !password)
        return res.status(400).json({ error: 'Faltan campos obligatorios.' });
    try {
        const [existe] = await db.query('SELECT id_cliente FROM ucliente WHERE correo = ?', [correo]);
        if (existe.length > 0) return res.status(409).json({ error: 'El correo ya está registrado.' });

        const hash = await bcrypt.hash(password, 10);
        // Inserción directa con AUTO_INCREMENT (sp_InsertarCliente requiere id manual)
        await db.query(
            'INSERT INTO ucliente (nombre, apellido, correo, password, objetivo, fecha_nacimiento) VALUES (?, ?, ?, ?, ?, ?)',
            [nombre, apellido, correo, hash, objetivo || null, fecha_nacimiento || null]
        );
        res.status(201).json({ mensaje: 'Cliente registrado correctamente.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
};

// ─── REGISTRO ENTRENADOR (solo admin puede usarlo) ────────────────────────────
// POST /api/auth/registro-entrenador
const registroEntrenador = async (req, res) => {
    const { nombre, apellido, correo, password, especialidad } = req.body;
    if (!nombre || !apellido || !correo || !password)
        return res.status(400).json({ error: 'Faltan campos obligatorios.' });
    try {
        const [existe] = await db.query('SELECT id_entrenador FROM uentrenador WHERE correo = ?', [correo]);
        if (existe.length > 0) return res.status(409).json({ error: 'Correo ya registrado.' });

        // Insertar datos del entrenador (sin password, modelo del compañero)
        const [r] = await db.query(
            'INSERT INTO uentrenador (nombre, apellido, correo, especialidad) VALUES (?, ?, ?, ?)',
            [nombre, apellido, correo, especialidad || null]
        );
        // Guardar credenciales de login en tabla auxiliar
        const hash = await bcrypt.hash(password, 10);
        await db.query(
            'INSERT INTO usuario_app (correo, password, rol, id_referencia) VALUES (?, ?, "entrenador", ?)',
            [correo, hash, r.insertId]
        );
        res.status(201).json({ mensaje: 'Entrenador registrado.', id_entrenador: r.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
};

// ─── REGISTRO ADMIN ───────────────────────────────────────────────────────────
// POST /api/auth/registro-admin
const registroAdmin = async (req, res) => {
    const { correo, password, nombre } = req.body;
    if (!correo || !password) return res.status(400).json({ error: 'Faltan campos.' });
    try {
        const [existe] = await db.query('SELECT id_usuario_app FROM usuario_app WHERE correo = ?', [correo]);
        if (existe.length > 0) return res.status(409).json({ error: 'Correo ya registrado.' });

        const hash = await bcrypt.hash(password, 10);
        await db.query(
            'INSERT INTO usuario_app (correo, password, rol, id_referencia) VALUES (?, ?, "admin", 0)',
            [correo, hash]
        );
        res.status(201).json({ mensaje: 'Admin registrado.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error interno.' });
    }
};

// ─── LOGIN UNIFICADO ──────────────────────────────────────────────────────────
// POST /api/auth/login
// Busca primero en ucliente, luego en usuario_app (entrenador/admin)
const login = async (req, res) => {
    const { correo, password } = req.body;
    if (!correo || !password) return res.status(400).json({ error: 'Correo y contraseña requeridos.' });

    try {
        // Intentar como cliente
        const [clientes] = await db.query('SELECT * FROM ucliente WHERE correo = ?', [correo]);
        if (clientes.length > 0) {
            const c = clientes[0];
            if (!await bcrypt.compare(password, c.password))
                return res.status(401).json({ error: 'Credenciales incorrectas.' });

            const token = jwt.sign(
                { id: c.id_cliente, nombre: c.nombre, correo: c.correo, rol: 'cliente' },
                process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
            );
            return res.json({ token, usuario: { id: c.id_cliente, nombre: c.nombre, apellido: c.apellido, rol: 'cliente' } });
        }

        // Intentar como entrenador o admin
        const [appUsers] = await db.query('SELECT * FROM usuario_app WHERE correo = ?', [correo]);
        if (appUsers.length > 0) {
            const u = appUsers[0];
            if (!await bcrypt.compare(password, u.password))
                return res.status(401).json({ error: 'Credenciales incorrectas.' });

            let nombre = 'Admin';
            let apellido = '';
            if (u.rol === 'entrenador') {
                const [e] = await db.query('SELECT nombre, apellido FROM uentrenador WHERE id_entrenador = ?', [u.id_referencia]);
                if (e.length > 0) { nombre = e[0].nombre; apellido = e[0].apellido; }
            }

            const token = jwt.sign(
                { id: u.id_referencia, id_usuario_app: u.id_usuario_app, nombre, correo: u.correo, rol: u.rol },
                process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
            );
            return res.json({ token, usuario: { id: u.id_referencia, nombre, apellido, rol: u.rol } });
        }

        return res.status(401).json({ error: 'Credenciales incorrectas.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error interno del servidor.' });
    }
};

module.exports = { registro, registroEntrenador, registroAdmin, login };
