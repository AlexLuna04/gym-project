# 🏋️ GymPro — Sistema de Gestión de Gimnasio

Aplicación web para gestión de gimnasio con roles de administrador, entrenador y cliente.
Backend en Node.js + Express, base de datos en MySQL 8.0, frontend en HTML/CSS/JavaScript.

---

## Requisitos previos

Antes de correr el proyecto necesitas tener instalado:

| Herramienta | Versión recomendada | Descarga |
|---|---|---|
| Node.js | 18 o superior | https://nodejs.org |
| MySQL | 8.0 | https://dev.mysql.com/downloads/mysql/ |
| MySQL Workbench | 8.0 | https://dev.mysql.com/downloads/workbench/ |

Para verificar que los tienes instalados, abre una terminal y ejecuta:
```bash
node --version    # debe mostrar v18.x.x o superior
npm --version     # debe mostrar 9.x.x o superior
```

---

## Estructura del proyecto

```
proyecto/
├── gym-backend/
│   ├── server.js                  ← Punto de entrada del servidor
│   ├── package.json               ← Dependencias Node.js
│   ├── .env                       ← Variables de entorno (configurar antes de correr)
│   ├── database_extension.sql     ← SQL adicional (ejecutar después del script principal)
│   ├── config/
│   │   └── db.js                  ← Conexión MySQL con driver mysql2
│   ├── middleware/
│   │   └── auth.js                ← Verificación JWT y control de roles
│   ├── routes/
│   │   └── index.js               ← Todas las rutas de la API REST
│   └── controllers/
│       ├── authController.js      ← Login y registro
│       ├── clienteController.js   ← CRUD y vistas de clientes
│       ├── claseController.js     ← Clases, inscripciones, asistencia
│       ├── membresiaController.js ← Membresías, suscripciones, pagos
│       ├── rutinaController.js    ← Rutinas, entrenadores, salas, equipos
│       └── dashboardController.js ← Estadísticas usando vistas SQL
│
├── gym-frontend/
│   ├── index.html                 ← Login + registro de cliente
│   ├── css/styles.css
│   ├── js/api.js                  ← Funciones compartidas (fetch, auth, utils)
│   └── pages/
│       ├── admin.html             ← Panel administrador
│       ├── entrenador.html        ← Panel entrenador
│       └── cliente.html           ← Panel cliente
│
└── script.sql                     ← Script completo de la BD (procedures, triggers, vistas)
```

---

## Paso 1 — Configurar la base de datos en MySQL Workbench

1. Abre **MySQL Workbench** y conéctate a tu servidor local (`root@localhost`).
2. Ve a **File → Open SQL Script** y abre el archivo `script.sql`.
3. Ejecuta todo el script con el botón de rayo (**⚡**) o `Ctrl+Shift+Enter`.
4. Verifica en el panel izquierdo que aparece la base de datos **proyectofinal** con todas sus tablas, vistas y procedures.
5. Ahora abre el archivo `gym-backend/database_extension.sql` y ejecútalo también. Este agrega `AUTO_INCREMENT` a las tablas y crea la tabla `usuario_app` necesaria para el login de entrenadores y administradores.

> **Importante:** si aparece el error `Failed to add the foreign key constraint` en la tabla `asistencia`, ejecuta primero este bloque en Workbench antes de correr el script:
> ```sql
> DROP TABLE IF EXISTS asistencia;
> ```
> Luego ejecuta el script completo nuevamente.

---

## Paso 2 — Configurar las variables de entorno

Abre el archivo `gym-backend/.env` en VS Code y ajusta los valores según tu instalación de MySQL:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=TU_CONTRASEÑA_AQUI    ← cambia esto
DB_NAME=proyectofinal
DB_PORT=3306
JWT_SECRET=clave_secreta_larga_y_segura_2026
JWT_EXPIRES_IN=1d
```

Si tu MySQL no tiene contraseña, deja `DB_PASSWORD=` vacío.

---

## Paso 3 — Instalar dependencias de Node.js

Abre una terminal en VS Code (`Ctrl + `` ` ``), navega a la carpeta `gym-backend` y ejecuta:

```bash
cd gym-backend
npm install
```

Esto instala automáticamente todas las bibliotecas del proyecto:

| Biblioteca | Versión | Para qué sirve |
|---|---|---|
| `express` | 4.18.x | Servidor web y manejo de rutas |
| `mysql2` | 3.6.x | **Driver de conexión a MySQL** (protocolo nativo con Promises) |
| `bcryptjs` | 2.4.x | Hashear contraseñas antes de guardarlas |
| `jsonwebtoken` | 9.0.x | Crear y verificar tokens JWT para autenticación |
| `cors` | 2.8.x | Permitir peticiones desde el navegador al servidor |
| `dotenv` | 16.x | Leer variables de entorno desde el archivo .env |
| `nodemon` | 3.0.x | Reinicio automático del servidor al guardar (solo desarrollo) |

> No necesitas instalar ninguna de estas manualmente — `npm install` las descarga todas desde el archivo `package.json`.

---

## Paso 4 — Iniciar el servidor

Desde la carpeta `gym-backend` en la terminal:

```bash
node server.js
```

Si quieres que el servidor se reinicie automáticamente al guardar cambios (útil mientras desarrollas):
```bash
npm run dev
```

Deberías ver en la terminal:
```
✅ Conectado a MySQL — base de datos: proyectofinal
🏋️  Gym Backend corriendo en http://localhost:3000
```

Si ves un error de MySQL como `ER_ACCESS_DENIED_ERROR`, revisa la contraseña en `.env`.
Si ves `Cannot find module`, asegúrate de haber ejecutado `npm install`.

---

## Paso 5 — Crear el primer usuario administrador

El administrador no puede registrarse desde la interfaz web (por seguridad). Se crea una sola vez usando **Postman** o cualquier cliente HTTP:

**Postman:** descárgalo en https://www.postman.com/downloads/

Crea una petición:
- Método: `POST`
- URL: `http://localhost:3000/api/auth/registro-admin`
- Body → raw → JSON:
```json
{
  "correo": "admin@gym.com",
  "password": "admin123",
  "nombre": "Administrador"
}
```

---

## Paso 6 — Abrir la aplicación

Abre tu navegador y ve a:

```
http://localhost:3000
```

Verás la pantalla de login. Usa las credenciales del administrador creado en el paso anterior.

Los clientes pueden registrarse directamente desde la pantalla de login haciendo clic en **"Regístrate como cliente"**.

Los entrenadores los crea el administrador desde su panel → sección **Entrenadores** → botón **+ Nuevo entrenador**.

---

## Credenciales de prueba (después del setup)

| Rol | Correo | Contraseña |
|---|---|---|
| Admin | admin@gym.com | admin123 |
| Entrenador | (el que crees desde el admin) | (la que ingreses) |
| Cliente | (el que se registre) | (la que ingrese) |

---

## Flujo recomendado para probar el sistema

1. **Admin:** crea una sala, una clase, una membresía y un entrenador.
2. **Admin:** programa la clase (asigna entrenador, sala, días y hora).
3. **Cliente:** se registra desde el login y solicita una membresía.
4. **Admin:** activa la suscripción del cliente (sección Suscripciones → Activar).
5. **Cliente:** se inscribe a la clase (ahora sí tiene membresía activa).
6. **Entrenador:** toma asistencia en la sección Asistencia.
7. **Entrenador:** crea una rutina y la asigna al cliente.
8. **Cliente:** ve su rutina en la sección "Mi Rutina".

---

## Endpoints principales de la API

| Método | Ruta | Descripción | Rol |
|---|---|---|---|
| POST | /api/auth/login | Login unificado | Público |
| POST | /api/auth/registro | Registro de cliente | Público |
| POST | /api/auth/registro-admin | Crear administrador | Público (solo setup) |
| POST | /api/auth/registro-entrenador | Crear entrenador | Admin |
| GET | /api/dashboard/admin | Estadísticas generales | Admin |
| GET | /api/dashboard/entrenador | Mis clases y rutinas | Entrenador |
| GET | /api/clases/programadas | Horario completo | Todos |
| POST | /api/clases/programadas | Programar clase | Admin, Entrenador |
| POST | /api/inscripciones | Inscribirse a clase | Cliente |
| GET | /api/inscripciones/mis-clases | Historial del cliente | Cliente |
| POST | /api/suscripciones/solicitar | Solicitar membresía | Cliente |
| PUT | /api/suscripciones/activar | Activar suscripción | Admin |
| PUT | /api/suscripciones/expirar | Expirar vencidas | Admin |
| GET | /api/clientes/:id/membresia | Membresía activa | Todos |
| GET | /api/clientes/:id/rutina | Rutina del cliente | Todos |
| POST | /api/asistencia | Registrar asistencia | Admin, Entrenador |
| GET | /api/salas | Salas con equipos | Todos |
| POST | /api/equipos | Agregar equipo | Admin |

Para ver todos los endpoints disponibles: `GET http://localhost:3000/api`

---

## Verificar triggers en Workbench

Para confirmar que los triggers están activos:
```sql
SHOW TRIGGERS FROM proyectofinal;
```

Para probarlos directamente:
```sql
-- Trigger 1: cliente sin membresía (debería fallar)
INSERT INTO inscripcion (id_cliente, id_clase, id_sala, dias_clase, hora_clase, estado_inscripcion)
VALUES (99, 1, 1, 'Lunes', '07:00:00', 'inscrito');

-- Trigger 3: conflicto de horario (debería fallar)
INSERT INTO clase_programada (id_clase, id_sala, dias_clase, hora_clase, capacidad, id_entrenador)
VALUES (1, 1, 'Lunes y Miércoles', '07:00:00', 25, 1);
```

---

## Notas técnicas

**Driver de conexión:** Se usa `mysql2/promise` que implementa el protocolo MySQL nativo en Node.js con soporte para async/await y pool de conexiones. Configurado en `config/db.js`.

**Seguridad:** Las contraseñas se hashean con `bcrypt` (factor 10) antes de guardarse. Ningún endpoint devuelve contraseñas. Los tokens JWT expiran en 1 día.

**Stored Procedures:** Toda operación de escritura en la BD pasa por un stored procedure con `START TRANSACTION` y `ROLLBACK` en caso de error. El backend los llama con `CALL sp_nombre(...)`.

**Vistas:** Los dashboards y reportes consultan directamente las vistas SQL en lugar de queries complejos en el backend, lo que mejora la mantenibilidad.
