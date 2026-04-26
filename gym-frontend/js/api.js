// js/api.js
// Funciones compartidas: llamadas a la API, autenticación, utilidades

const API = 'http://localhost:3000/api';

// ─── Obtener el token guardado ────────────────────────────────────────────────
function getToken() {
    return localStorage.getItem('token');
}

// ─── Obtener datos del usuario logueado ───────────────────────────────────────
function getUsuario() {
    const u = localStorage.getItem('usuario');
    return u ? JSON.parse(u) : null;
}

// ─── Verificar que hay sesión activa, si no redirigir al login ────────────────
function requireAuth(rolPermitido = null) {
    const token   = getToken();
    const usuario = getUsuario();
    if (!token || !usuario) {
        window.location.href = '/index.html';
        return null;
    }
    if (rolPermitido && usuario.rol !== rolPermitido) {
        alert('No tienes permiso para ver esta página.');
        window.location.href = '/index.html';
        return null;
    }
    return usuario;
}

// ─── Función genérica para llamar a la API ────────────────────────────────────
async function apiFetch(endpoint, opciones = {}) {
    const token = getToken();
    const config = {
        headers: {
            'Content-Type':  'application/json',
            'Authorization': `Bearer ${token}`
        },
        ...opciones
    };
    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    const res  = await fetch(`${API}${endpoint}`, config);
    const data = await res.json();

    if (res.status === 401 || res.status === 403) {
        logout();
        return null;
    }
    if (!res.ok) {
        // Extraer mensaje de error de forma segura (puede venir de trigger o del backend)
        const msg = typeof data.error === 'string'
            ? data.error
            : (data.message || data.sqlMessage || 'Error desconocido.');
        throw new Error(msg);
    }
    return data;
}

// ─── Cerrar sesión ────────────────────────────────────────────────────────────
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = '/index.html';
}

// ─── Mostrar mensaje temporal ─────────────────────────────────────────────────
function mostrarMensaje(elementoId, texto, tipo = 'success') {
    const el = document.getElementById(elementoId);
    if (!el) return;
    el.textContent = texto;
    el.className   = tipo === 'success' ? 'success-msg' : 'error-msg';
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 4000);
}

// ─── Formatear fecha legible ──────────────────────────────────────────────────
function formatFecha(fechaStr) {
    if (!fechaStr) return '-';
    return new Date(fechaStr).toLocaleDateString('es-CO', {
        year: 'numeric', month: 'short', day: 'numeric'
    });
}

// ─── Formatear moneda ─────────────────────────────────────────────────────────
function formatMoneda(valor) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency', currency: 'COP', maximumFractionDigits: 0
    }).format(valor);
}

// ─── Insertar nombre de usuario en elemento con id="nombreUsuario" ────────────
function mostrarNombreUsuario() {
    const u = getUsuario();
    const el = document.getElementById('nombreUsuario');
    if (el && u) el.textContent = u.nombre + ' ' + (u.apellido || '');
}

// ─── Asociar botón de logout ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    mostrarNombreUsuario();
    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) btnLogout.addEventListener('click', logout);
});
