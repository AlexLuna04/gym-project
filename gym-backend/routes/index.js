// routes/index.js
const express = require('express');
const router  = express.Router();

const { verificarToken, soloRol } = require('../middleware/auth');

const auth       = require('../controllers/authController');
const clientes   = require('../controllers/clienteController');
const clases     = require('../controllers/claseController');
const membresias = require('../controllers/membresiaController');
const rutinas    = require('../controllers/rutinaController');
const dashboard  = require('../controllers/dashboardController');

// ════════════════════════════════════════════════════════════
// AUTENTICACIÓN — rutas públicas
// ════════════════════════════════════════════════════════════
router.post('/auth/login',             auth.login);
router.post('/auth/registro',          auth.registro);               // registro cliente
router.post('/auth/registro-entrenador', verificarToken, soloRol('admin'), auth.registroEntrenador);
router.post('/auth/registro-admin',    auth.registroAdmin);          // solo para setup inicial

// ════════════════════════════════════════════════════════════
// DASHBOARD
// ════════════════════════════════════════════════════════════
router.get('/dashboard/admin',
    verificarToken, soloRol('admin'), dashboard.dashboardAdmin);
router.get('/dashboard/entrenador',
    verificarToken, soloRol('admin','entrenador'), dashboard.dashboardEntrenador);

// ════════════════════════════════════════════════════════════
// CLIENTES
// ════════════════════════════════════════════════════════════
router.get('/clientes',                   verificarToken, soloRol('admin','entrenador'), clientes.getClientes);
router.get('/clientes/:id',               verificarToken, clientes.getClientePorId);
router.get('/clientes/:id/membresia',     verificarToken, clientes.getMembresiaActiva);
router.get('/clientes/:id/historial',     verificarToken, clientes.getHistorialClases);
router.get('/clientes/:id/rutina',        verificarToken, clientes.getRutinaCliente);
router.get('/clientes/:id/top-clases',    verificarToken, clientes.getTopClasesCliente);
router.put('/clientes/:id/objetivo',      verificarToken, clientes.actualizarObjetivo);
router.put('/clientes/:id/password',      verificarToken, clientes.actualizarPassword);
router.put('/clientes/:id/rutina',        verificarToken, soloRol('admin','entrenador'), clientes.actualizarRutina);
router.delete('/clientes/:id',            verificarToken, soloRol('admin'), clientes.eliminarCliente);

// ════════════════════════════════════════════════════════════
// CLASES
// ════════════════════════════════════════════════════════════
router.get('/clases',                     verificarToken, clases.getClases);
router.post('/clases',                    verificarToken, soloRol('admin'), clases.crearClase);
router.delete('/clases/:id',              verificarToken, soloRol('admin'), clases.eliminarClase);

router.get('/clases/programadas',         verificarToken, clases.getClasesProgramadas);
router.post('/clases/programadas',        verificarToken, soloRol('admin','entrenador'), clases.crearClaseProgramada);
router.delete('/clases/programadas',      verificarToken, soloRol('admin'), clases.eliminarClaseProgramada);

// ════════════════════════════════════════════════════════════
// INSCRIPCIONES Y ASISTENCIA
// ════════════════════════════════════════════════════════════
router.post('/inscripciones',             verificarToken, soloRol('cliente'), clases.inscribirse);
router.get('/inscripciones/mis-clases',   verificarToken, soloRol('cliente'), clases.misClases);
router.put('/inscripciones/cancelar',     verificarToken, soloRol('cliente'), clases.cancelarInscripcion);

router.get('/asistencia/clase',           verificarToken, soloRol('admin','entrenador'), clases.getInscritosPorClase);
router.post('/asistencia',                verificarToken, soloRol('admin','entrenador'), clases.marcarAsistencia);

// ════════════════════════════════════════════════════════════
// MEMBRESÍAS Y SUSCRIPCIONES
// ════════════════════════════════════════════════════════════
router.get('/membresias',                 verificarToken, membresias.getMembresias);
router.get('/membresias/populares',       verificarToken, soloRol('admin'), membresias.getMembresiasPopulares);
router.post('/membresias',                verificarToken, soloRol('admin'), membresias.crearMembresia);
router.put('/membresias/:id/precio',      verificarToken, soloRol('admin'), membresias.actualizarPrecio);
router.delete('/membresias/:id',          verificarToken, soloRol('admin'), membresias.eliminarMembresia);

router.post('/suscripciones/solicitar',   verificarToken, soloRol('cliente'), membresias.solicitarSuscripcion);
router.put('/suscripciones/activar',      verificarToken, soloRol('admin'), membresias.activarSuscripcion);
router.put('/suscripciones/cancelar',     verificarToken, soloRol('admin'), membresias.cancelarSuscripcion);
router.put('/suscripciones/expirar',      verificarToken, soloRol('admin'), membresias.expirarSuscripciones);
router.get('/suscripciones/pendientes',   verificarToken, soloRol('admin'), membresias.getSuscripcionesPendientes);

// ════════════════════════════════════════════════════════════
// PAGOS
// ════════════════════════════════════════════════════════════
router.get('/pagos',                      verificarToken, soloRol('admin'), membresias.getPagos);
router.post('/pagos',                     verificarToken, soloRol('admin'), membresias.registrarPago);

// ════════════════════════════════════════════════════════════
// RUTINAS
// ════════════════════════════════════════════════════════════
router.get('/rutinas',                    verificarToken, rutinas.getRutinas);
router.post('/rutinas',                   verificarToken, soloRol('admin','entrenador'), rutinas.crearRutina);
router.delete('/rutinas/:id',             verificarToken, soloRol('admin'), rutinas.eliminarRutina);

// ════════════════════════════════════════════════════════════
// ENTRENADORES
// ════════════════════════════════════════════════════════════
router.get('/entrenadores',               verificarToken, rutinas.getEntrenadores);
router.delete('/entrenadores/:id',        verificarToken, soloRol('admin'), rutinas.eliminarEntrenador);

// ════════════════════════════════════════════════════════════
// SALAS Y EQUIPOS
// ════════════════════════════════════════════════════════════
router.get('/salas',                      verificarToken, rutinas.getSalas);
router.post('/salas',                     verificarToken, soloRol('admin'), rutinas.crearSala);
router.delete('/salas/:id',               verificarToken, soloRol('admin'), rutinas.eliminarSala);

router.post('/equipos',                   verificarToken, soloRol('admin'), rutinas.crearEquipo);
router.put('/equipos/:id/mantenimiento',  verificarToken, soloRol('admin'), rutinas.actualizarMantenimiento);
router.delete('/equipos/:id',             verificarToken, soloRol('admin'), rutinas.eliminarEquipo);

module.exports = router;

// Token admin
// eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MCwiaWRfdXN1YXJpb19hcHAiOjIsIm5vbWJyZSI6IkFkbWluIiwiY29ycmVvIjoiYWRtaW4xQGd5bS5jb20iLCJyb2wiOiJhZG1pbiIsImlhdCI6MTc3NzA1ODU1OSwiZXhwIjoxNzc3MTQ0OTU5fQ.Aa5qg0xwnw3HD0qSTsg1Eb4O1CgeR-utpGV5D53_skI

// Token cliente
// eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwibm9tYnJlIjoiTWFyw61hIiwiY29ycmVvIjoibWFyaWFAZ3ltLmNvbSIsInJvbCI6ImNsaWVudGUiLCJpYXQiOjE3NzcwNTg5ODQsImV4cCI6MTc3NzE0NTM4NH0.JOP3U8YwRYsQMiNEpbsP37Rg8bWAs8OQME35yhaDv80

// Token cliente sin membresia
// eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Miwibm9tYnJlIjoiUGVkcm8iLCJjb3JyZW8iOiJwZWRyb0BneW0uY29tIiwicm9sIjoiY2xpZW50ZSIsImlhdCI6MTc3NzA1OTQyNSwiZXhwIjoxNzc3MTQ1ODI1fQ.ntSlnWMW5uW7Itpbt1GErJY063lSCbXNLEUdn6lSEZk