// middleware/auth.js
// Verifica el token JWT y controla acceso por rol

const jwt = require('jsonwebtoken');
require('dotenv').config();

// ─── Verifica que el token sea válido ────────────────────────────────────────
const verificarToken = (req, res, next) => {
    // El token viene en el header: Authorization: Bearer <token>
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // extrae solo el token

    if (!token) {
        return res.status(401).json({ error: 'Acceso denegado. Token requerido.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.usuario = decoded; // guarda los datos del usuario en la request
        next();
    } catch (err) {
        return res.status(403).json({ error: 'Token inválido o expirado.' });
    }
};

// ─── Verifica que el usuario tenga el rol requerido ──────────────────────────
// Uso: soloRol('admin') o soloRol('admin', 'entrenador')
const soloRol = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({ error: 'No autenticado.' });
        }
        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                error: `Acceso denegado. Se requiere rol: ${rolesPermitidos.join(' o ')}`
            });
        }
        next();
    };
};

module.exports = { verificarToken, soloRol };
