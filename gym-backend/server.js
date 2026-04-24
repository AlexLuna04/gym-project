// server.js
// Punto de entrada del servidor Node.js + Express

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');

const app    = express();
const PORT   = process.env.PORT || 3000;
const routes = require('./routes/index');

// ─── Middlewares globales ─────────────────────────────────────────────────────
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// ─── Servir frontend: busca la carpeta gym-frontend en varias ubicaciones ─────
// Funciona sin importar desde dónde ejecutes el servidor
const posiblesFrontend = [
    path.join(__dirname, '../gym-frontend'),   // si gym-backend y gym-frontend son hermanos
    path.join(__dirname, 'gym-frontend'),      // si gym-frontend está DENTRO de gym-backend
    path.join(__dirname, '../../gym-frontend') // un nivel más arriba
];
const frontendPath = posiblesFrontend.find(p => fs.existsSync(p));
if (frontendPath) {
    console.log(`📁 Frontend encontrado en: ${frontendPath}`);
    app.use(express.static(frontendPath));
    app.get('/', (req, res) => res.sendFile(path.join(frontendPath, 'index.html')));
} else {
    console.warn('⚠️  Carpeta gym-frontend no encontrada. Solo la API estará disponible.');
    app.get('/', (req, res) => res.json({ mensaje: 'API GymPro funcionando. Frontend no encontrado.' }));
}

// ─── Rutas de la API ──────────────────────────────────────────────────────────
app.use('/api', routes);

// ─── Ruta /api sin endpoint: muestra ayuda ────────────────────────────────────
// Esto evita el error "ruta /api no encontrada" al abrir en el navegador
app.get('/api', (req, res) => {
    res.json({
        mensaje: '✅ API GymPro funcionando correctamente',
        endpoints: {
            auth:        ['POST /api/auth/login', 'POST /api/auth/registro'],
            dashboard:   ['GET /api/dashboard/admin', 'GET /api/dashboard/entrenador'],
            clientes:    ['GET /api/clientes', 'GET /api/clientes/:id'],
            clases:      ['GET /api/clases', 'GET /api/clases/programadas', 'POST /api/clases/programadas'],
            inscripciones: ['POST /api/inscripciones', 'GET /api/inscripciones/mis-clases'],
            rutinas:     ['GET /api/rutinas', 'POST /api/rutinas', 'POST /api/rutinas/:id/asignar'],
            otros:       ['GET /api/salas', 'GET /api/membresias', 'GET /api/pagos']
        }
    });
});

// ─── Manejo de rutas no encontradas ──────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({
        error: `Ruta ${req.method} ${req.path} no encontrada.`,
        sugerencia: 'Visita GET /api para ver todos los endpoints disponibles.'
    });
});

// ─── Manejo global de errores ─────────────────────────────────────────────────
app.use((err, req, res, next) => {
    console.error('Error no manejado:', err);
    res.status(500).json({ error: 'Error interno del servidor.' });
});

// ─── Iniciar servidor ─────────────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`\n🏋️  Gym Backend corriendo en http://localhost:${PORT}`);
    console.log(`📋  API disponible en http://localhost:${PORT}/api`);
    console.log(`\nRutas disponibles:`);
    console.log(`  POST /api/auth/login`);
    console.log(`  POST /api/auth/registro`);
    console.log(`  GET  /api/clases/programadas`);
    console.log(`  GET  /api/dashboard/admin`);
    console.log(`  ...y más (ver routes/index.js)\n`);
});