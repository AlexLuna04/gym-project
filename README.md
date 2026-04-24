# 🏋️ GymPro — Sistema de Gestión de Gimnasio

## Estructura del proyecto

```
gym-project/
├── gym-backend/           ← Servidor Node.js + Express
│   ├── server.js          ← Punto de entrada
│   ├── package.json
│   ├── .env               ← Variables de entorno (NO subir a Git)
│   ├── database.sql       ← Script para crear la BD en MySQL
│   ├── config/
│   │   └── db.js          ← Conexión a MySQL
│   ├── middleware/
│   │   └── auth.js        ← Verificación JWT y roles
│   ├── routes/
│   │   └── index.js       ← Todas las rutas de la API
│   └── controllers/
│       ├── authController.js
│       ├── clienteController.js
│       ├── claseController.js
│       ├── rutinaController.js
│       └── dashboardController.js
│
└── gym-frontend/          ← Páginas HTML
    ├── index.html         ← Login
    ├── css/styles.css
    ├── js/api.js          ← Funciones compartidas
    └── pages/
        ├── admin.html
        ├── entrenador.html
        └── cliente.html
```

---

## PASO 1 — Crear la base de datos en MySQL Workbench

1. Abre **MySQL Workbench**
2. Conéctate a tu servidor local
3. Ve a `File → Open SQL Script` y abre `gym-backend/database.sql`
4. Haz clic en el botón de rayo (⚡) para ejecutar todo el script
5. Verifica que se creó la base de datos `gym_db` con todas las tablas

---

## PASO 2 — Configurar el backend en VS Code

1. Abre la carpeta `gym-backend` en VS Code
2. Abre el archivo `.env` y ajusta tu contraseña de MySQL:

```env
DB_PASSWORD=tu_contraseña_de_mysql
```

3. Abre la terminal en VS Code (`Ctrl + `` ` ``) y ejecuta:

```bash
npm install
```

Esto instala: express, mysql2, bcryptjs, jsonwebtoken, cors, dotenv

4. Para iniciar el servidor:

```bash
node server.js
```

O si instalas nodemon (recarga automática al guardar):
```bash
npm run dev
```

Deberías ver:
```
✅ Conectado a MySQL correctamente
🏋️  Gym Backend corriendo en http://localhost:3000
```

---

## PASO 3 — Ejecutar el frontend

El backend ya sirve los archivos HTML automáticamente.
Abre tu navegador en: **http://localhost:3000**

Verás la página de login.

---

## Usuarios de prueba

Los datos de ejemplo en `database.sql` usan hashes de ejemplo. Para crear usuarios reales, usa el endpoint de registro:

**POST** `http://localhost:3000/api/auth/registro`
```json
{
  "nombre": "Admin",
  "apellido": "Sistema",
  "correo": "admin@gym.com",
  "password": "123456",
  "rol": "admin"
}
```

Roles disponibles: `cliente`, `entrenador`, `admin`

---

## Endpoints principales de la API

| Método | Ruta | Descripción | Rol |
|--------|------|-------------|-----|
| POST | /api/auth/login | Login | Público |
| POST | /api/auth/registro | Registro | Público |
| GET | /api/dashboard/admin | Estadísticas | Admin |
| GET | /api/dashboard/entrenador | Dashboard entrenador | Admin, Entrenador |
| GET | /api/clientes | Listar clientes | Admin, Entrenador |
| GET | /api/clases/programadas | Horario completo | Todos |
| POST | /api/inscripciones | Inscribirse a clase | Cliente |
| GET | /api/inscripciones/mis-clases | Mis clases | Cliente |
| GET | /api/rutinas | Listar rutinas | Todos |
| POST | /api/rutinas | Crear rutina | Admin, Entrenador |
| POST | /api/rutinas/:id/asignar | Asignar rutina | Admin, Entrenador |
| GET | /api/pagos | Ver pagos | Admin |
| GET | /api/salas | Ver salas y equipos | Todos |

---

## Cómo funciona el login y los roles

1. El usuario envía correo y contraseña a `/api/auth/login`
2. El servidor verifica la contraseña con bcrypt
3. Si es correcta, devuelve un **JWT token** con el rol del usuario
4. El frontend guarda ese token en `localStorage`
5. Cada página verifica el rol y redirige según corresponda:
   - `admin` → `pages/admin.html`
   - `entrenador` → `pages/entrenador.html`
   - `cliente` → `pages/cliente.html`
6. Todas las llamadas a la API incluyen el token en el header:
   `Authorization: Bearer <token>`

---

## Dependencias instaladas

```
express      → Servidor web
mysql2       → Conexión a MySQL (con promesas)
bcryptjs     → Hashear contraseñas
jsonwebtoken → Crear y verificar tokens JWT
cors         → Permitir peticiones desde el frontend
dotenv       → Leer el archivo .env
nodemon      → Reinicio automático (solo desarrollo)
```

---

## Próximos pasos sugeridos

- [ ] Agregar página de detalle del cliente
- [ ] Implementar registro de asistencia completo
- [ ] Agregar CRUD completo de ejercicios desde el panel
- [ ] Agregar paginación a las tablas
- [ ] Implementar búsqueda de clientes
- [ ] Agregar validaciones más robustas en el backend
- [ ] Implementar refresh tokens para mayor seguridad
