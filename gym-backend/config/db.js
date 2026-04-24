// config/db.js
// Conexión a MySQL usando pool (reutiliza conexiones, más eficiente)

const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host:     process.env.DB_HOST     || 'localhost',
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME     || 'proyectofinal',
    port:     process.env.DB_PORT     || 3306,
    waitForConnections: true,
    connectionLimit:    10,   // máximo 10 conexiones simultáneas
    queueLimit:         0
});

// Prueba que la conexión funciona al iniciar
pool.getConnection()
    .then(conn => {
        console.log('✅ Conectado a MySQL — base de datos: proyectofinal');
        conn.release();
    })
    .catch(err => {
        console.error('❌ Error al conectar con MySQL:', err.message);
        process.exit(1); // detiene el servidor si no hay conexión
    });

module.exports = pool;
