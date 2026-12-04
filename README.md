# Slack (TP) · Backend

API REST de una app de mensajería por equipos inspirada en Slack: **workspaces**, **canales** y **mensajes**, con registro, verificación por email y login con JWT. Hecha con Node.js, Express y MongoDB, organizada en capas.

> Proyecto académico, sin fines comerciales. El nombre y el logo de Slack son marcas de sus titulares.

| | |
|---|---|
| **API publicada** | https://tp-slack-api.vercel.app/api (probá [`/api/health`](https://tp-slack-api.vercel.app/api/health)) |
| **App web** | https://tp-slack-web.vercel.app |
| **Repo del frontend** | https://github.com/Saint-Dev-JS/Tp-Slack-Final-Frontend |
| **Colección de Postman** | [`docs/TeamChat.postman_collection.json`](docs/TeamChat.postman_collection.json) |

---

## Índice
1. [Funcionalidades](#funcionalidades)
2. [Stack](#stack)
3. [Estructura](#estructura)
4. [Arquitectura](#arquitectura)
5. [Instalación y ejecución](#instalación-y-ejecución)
6. [Variables de entorno](#variables-de-entorno)
7. [Base de datos en MongoDB Atlas](#base-de-datos-en-mongodb-atlas)
8. [Emails de verificación con Gmail](#emails-de-verificación-con-gmail)
9. [Flujo de autenticación](#flujo-de-autenticación)
10. [Endpoints](#endpoints)
11. [Formato de respuestas y errores](#formato-de-respuestas-y-errores)
12. [Modelo de datos](#modelo-de-datos)
13. [Permisos](#permisos)
14. [Colección de Postman](#colección-de-postman)
15. [Deploy en Vercel](#deploy-en-vercel)

## Funcionalidades

- **Entidad principal `Workspace`** con CRUD completo, y **entidad relacionada `Channel`** (CRUD completo) que pertenece a un workspace por referencia (`Channel.workspace → Workspace`). También `User` y `Message` (`Message.channel → Channel`). Las respuestas devuelven las relaciones resueltas con **`populate`**.
- Registro con validación, **email de activación** (nodemailer) y reenvío del link.
- Login bloqueado hasta verificar el email. Sesión con **JWT Bearer** que expira.
- Workspaces: crear, listar, ver, editar, eliminar en cascada, invitar y quitar miembros, salir.
- Canales por workspace (cada workspace nace con `#general`), con nombres únicos y normalizados.
- Mensajes: enviar, listar paginado, editar (marca "editado") y eliminar. El dueño del workspace puede moderar.

## Stack

| | Tecnologías |
|---|---|
| Runtime | Node.js 18+ |
| Framework | Express 5 |
| Base de datos | MongoDB (Atlas) + Mongoose |
| Seguridad | bcrypt, jsonwebtoken, express-validator, cors |
| Emails | nodemailer (Gmail SMTP, o Ethereal en desarrollo) |
| Config | dotenv |
| Deploy | Vercel (función serverless) |

## Estructura

```
backend/
├── api/index.js            # Entrada para Vercel (reutiliza la conexión a MongoDB)
├── docs/                   # Colección de Postman y guía de deploy
├── scripts/                # db:atlas, db:check, mail:gmail
├── src/
│   ├── server.js           # Arranque local: conecta a Mongo y levanta Express
│   ├── app.js              # Express: CORS, JSON, rutas, 404 y errorHandler
│   ├── config/             # env.js (dotenv), db.js (mongoose), srvDns.js
│   ├── routes/             # URLs + middlewares (auth, validación)
│   ├── controllers/        # Leen la request y arman la response
│   ├── services/           # Lógica de negocio y permisos
│   ├── repositories/       # Único lugar que habla con la BD
│   ├── models/             # User, Workspace, Channel, Message
│   ├── middlewares/        # auth (JWT), validate, error (centralizado)
│   ├── validators/         # Reglas de express-validator
│   └── utils/              # AppError, mailer, templates de email
├── .env.example
├── package.json
└── vercel.json
```

## Arquitectura

Cada request recorre las capas en un solo sentido:

```
routes  →  middlewares (authenticate, validate)  →  controllers  →  services  →  repositories  →  MongoDB
                                                                     │
                                         errores (AppError) ─────────┴──→  errorHandler centralizado
```

- **routes/**: solo mapean método + URL a un controller, encadenando `authenticate` y `validate(reglas)`.
- **controllers/**: toman `req.params`, `req.body`, `req.user`; llaman al service y responden con `res.status().json()`. No tienen lógica de negocio.
- **services/**: reglas de negocio (¿es miembro?, ¿es dueño?, nombres únicos, borrado en cascada, hash de contraseñas, emisión de JWT, envío del email). Lanzan `AppError` con el código HTTP correcto.
- **repositories/**: todas las consultas a Mongoose. Ningún otro archivo importa los modelos.

**Middlewares**
| Middleware | Archivo | Qué hace |
|---|---|---|
| CORS | `app.js` | Solo acepta el origen `FRONTEND_URL` (se pueden poner varios separados por coma). Permite requests sin origin (Postman). |
| Validación de input | `middlewares/validate.middleware.js` + `validators/` | Ejecuta reglas de express-validator y responde 400 con el detalle por campo. |
| Autenticación JWT | `middlewares/auth.middleware.js` | Exige `Authorization: Bearer <token>`, verifica firma y expiración, y carga `req.user`. |
| Errores centralizado | `middlewares/error.middleware.js` | Convierte `AppError`, errores de Mongoose (CastError, ValidationError, duplicados), JSON inválido y 404 en una respuesta uniforme. Express 5 propaga solo los errores de funciones `async`. |

## Instalación y ejecución

**Requisitos:** Node.js 18 o superior y un MongoDB (Atlas, local o Docker).

```bash
git clone <url-de-este-repo>
cd <carpeta-del-repo>
npm install
cp .env.example .env     # en Windows: copy .env.example .env
# completá .env (ver Variables de entorno)
npm run dev              # http://localhost:4000/api
```

`npm start` corre el servidor sin recarga automática. Para probar que anda: http://localhost:4000/api/health.

Comandos útiles:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta la API y la reinicia al guardar cambios |
| `npm start` | Levanta la API |
| `npm run db:atlas` | Pide la cadena de conexión de Atlas, la prueba y la guarda en `.env` |
| `npm run db:check` | Muestra a qué base está conectado y cuántos documentos hay |
| `npm run mail:gmail` | Configura el envío de emails con Gmail y manda un email de prueba |

## Variables de entorno

Archivo `.env` (no se sube a GitHub; hay un `.env.example` de modelo):

| Variable | Ejemplo | Descripción |
|---|---|---|
| `PORT` | `4000` | Puerto de la API |
| `NODE_ENV` | `development` | `development` imprime el link de verificación en consola; `production` oculta detalles de errores 500 |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/tp-slack` o `mongodb+srv://…mongodb.net/` | Conexión a MongoDB local o Atlas (**obligatoria**). `npm run db:atlas` la configura sola |
| `MONGO_DB_NAME` | `tp-slack` | Nombre de la base cuando la URI no trae uno (como la de Atlas) |
| `JWT_SECRET` | `un-secreto-largo` | Clave para firmar los JWT (**obligatoria**) |
| `JWT_EXPIRES_IN` | `1d` | Expiración del token (`15m`, `2h`, `7d`…) |
| `FRONTEND_URL` | `http://localhost:5173` | Origen permitido por CORS y base del link del email |
| `BACKEND_URL` | `http://localhost:4000` | Solo informativo para los logs |
| `EMAIL_VERIFICATION_EXPIRES_HOURS` | `24` | Validez del link de activación |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | `smtp.gmail.com` / `465` / `true` | Servidor SMTP |
| `SMTP_USER` / `SMTP_PASS` | `tu@gmail.com` / `app-password` | Credenciales SMTP |
| `MAIL_FROM` | `"Slack TP <no-reply@slack-tp.local>"` | Remitente |

`FRONTEND_URL` acepta varias URLs separadas por coma (por ejemplo `https://tp-slack-web.vercel.app,http://localhost:5173`): todas pasan por CORS y la primera se usa en el link del email.

## Base de datos en MongoDB Atlas

[MongoDB Atlas](https://www.mongodb.com/atlas) es MongoDB en la nube, con un plan gratis (M0) que alcanza para el TP. Así se conecta:

1. **Crear la cuenta:** entrá a https://www.mongodb.com/cloud/atlas/register y registrate (podés usar tu cuenta de Google).
2. **Crear el cluster:** elegí el plan **Free (M0)**, proveedor **AWS** y región **São Paulo (sa-east-1)** (la más cercana a Argentina). Nombre: `Cluster0`. *Create Deployment*.
3. **Crear el usuario de la base:** Atlas te pide un usuario y contraseña (*Database Access*). Elegí un usuario (por ejemplo `tpslack`) y apretá *Autogenerate Secure Password*. **Copiá la contraseña** y guardala: la vas a necesitar en el paso 6. *Create Database User*.
4. **Permitir el acceso desde tu red:** en *Network Access* → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`) → *Confirm*. Para un TP es lo más práctico; en producción conviene permitir solo las IP necesarias.
5. **Copiar la cadena de conexión:** en *Database* (o *Clusters*) → **Connect** → **Drivers** → Node.js. Copiá la URI, que se ve así:
   `mongodb+srv://tpslack:<db_password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`
6. **Conectarla con el proyecto:** en la terminal de VS Code, en la carpeta `backend`:
   ```bash
   npm run db:atlas
   ```
   Pegá la URI, apretá Enter y escribí la contraseña cuando la pida (no se ve al escribir). El comando prueba la conexión y, si funciona, guarda `MONGO_URI` en `backend/.env` (la URI anterior queda comentada por si querés volver).
7. **Reiniciar:** en la terminal, `Ctrl+C` y `npm run dev`. En la consola del backend tiene que aparecer `MongoDB Atlas conectado: base "tp-slack"`.
8. **Probar:** la base nueva empieza vacía, así que registrate de nuevo desde el frontend. En Atlas → *Browse Collections* vas a ver la base `tp-slack` con las colecciones `users`, `workspaces`, `channels` y `messages`.

Para ver en cualquier momento a qué base está conectado el proyecto y cuántos documentos tiene cada colección: `npm run db:check`.

**Errores comunes**

| Mensaje | Solución |
|---|---|
| *Usuario o contraseña incorrectos* | Revisá el usuario en *Database Access* (podés editarlo y generar otra contraseña) y corré `npm run db:atlas` otra vez. |
| *Tu IP no está permitida* / *Server selection timed out* | Agregá `0.0.0.0/0` en *Network Access*. Algunas redes (facultad, trabajo) bloquean el puerto 27017: probá con otra red o con los datos del celular. |
| *No se encontró el servidor* (`querySrv`) | La URI está incompleta o mal copiada: tiene que terminar en `.mongodb.net/...`. |

> ⚠️ No subas `backend/.env` a GitHub: tiene la contraseña de la base. Ya está en `.gitignore`.

## Emails de verificación con Gmail

Cada persona que se registra recibe un email con un link para activar la cuenta, y **no puede iniciar sesión hasta hacer clic en ese link**. Para que los emails lleguen de verdad, configurá una cuenta de Gmail:

1. Entrá a https://myaccount.google.com/security y activá la **Verificación en 2 pasos** (Google lo exige para el paso siguiente).
2. Entrá a https://myaccount.google.com/apppasswords, escribí un nombre (por ejemplo `TP Slack`) y apretá **Crear**. Google te muestra una **contraseña de aplicación de 16 letras**: copiala (no es tu contraseña normal).
3. En la terminal de VS Code, en la carpeta `backend`:
   ```bash
   npm run mail:gmail
   ```
   Escribí tu Gmail y la contraseña de aplicación. El comando prueba la conexión, te manda un email de prueba y guarda la configuración en `backend/.env`.
4. Reiniciá el backend.

> El link del email usa `FRONTEND_URL`. En local apunta a `http://localhost:5173`; en la versión publicada, a la web de Vercel. Si alguien no recibe el email, que revise Spam o use *Reenviar enlace de verificación*.

**Emails:** con Gmail hay que activar la verificación en 2 pasos y crear una *contraseña de aplicación* para `SMTP_PASS`. Si dejás `SMTP_HOST` vacío, en desarrollo se crea una cuenta de prueba de [Ethereal](https://ethereal.email) y en la consola aparece una URL para ver el email enviado.

## Flujo de autenticación

1. `POST /api/auth/register` → valida datos, hashea la contraseña con **bcrypt** (10 rondas), genera un token aleatorio de 32 bytes y guarda **solo su hash SHA-256** con vencimiento. Envía el email con el link `FRONTEND_URL/verify-email/<token>`.
2. El usuario abre el link → la página del frontend llama a `GET /api/auth/verify/:token` → la cuenta queda `isVerified: true` y el token se borra (un solo uso).
3. `POST /api/auth/login` → compara con `bcrypt.compare`. Si el email no está verificado responde **403** (`details.code = "EMAIL_NOT_VERIFIED"`). Si todo está bien devuelve un **JWT** firmado con `JWT_SECRET` y con expiración `JWT_EXPIRES_IN`.
4. El frontend guarda el token y lo manda en cada request como `Authorization: Bearer <token>`. Si la API responde 401 (token vencido o inválido) se cierra la sesión.
5. `POST /api/auth/resend-verification` genera un link nuevo. Responde siempre lo mismo para no revelar qué emails existen.

La contraseña nunca se devuelve (`select: false` en el modelo y se quita en `toJSON`).

## Endpoints

Base URL publicada: **`https://tp-slack-api.vercel.app/api`** · Base URL local: `http://localhost:4000/api` · 🔒 = requiere `Authorization: Bearer <token>`

### Auth
| Método | Ruta | Body | Descripción |
|---|---|---|---|
| GET | `/health` | – | Estado de la API |
| POST | `/auth/register` | `{ name, email, password }` | Crea la cuenta y envía el email. Contraseña: mín. 8, con letra y número |
| GET | `/auth/verify/:token` | – | Verifica el email |
| POST | `/auth/resend-verification` | `{ email }` | Reenvía el link |
| POST | `/auth/login` | `{ email, password }` | Devuelve `{ token, user }` |
| GET 🔒 | `/auth/me` | – | Usuario autenticado |

### Workspaces 🔒
| Método | Ruta | Body | Quién |
|---|---|---|---|
| GET | `/workspaces` | – | Workspaces donde soy miembro |
| POST | `/workspaces` | `{ name, description? }` | Cualquiera (queda como dueño; se crea `#general`) |
| GET | `/workspaces/:id` | – | Miembros |
| PUT | `/workspaces/:id` | `{ name?, description? }` | Dueño |
| DELETE | `/workspaces/:id` | – | Dueño (borra canales y mensajes) |
| POST | `/workspaces/:id/members` | `{ email }` | Miembros (el invitado debe estar verificado) |
| DELETE | `/workspaces/:id/members/:userId` | – | Dueño, o el propio miembro para salir |

### Canales 🔒
| Método | Ruta | Body | Quién |
|---|---|---|---|
| GET | `/workspaces/:id/channels` | – | Miembros |
| POST | `/workspaces/:id/channels` | `{ name, description? }` | Miembros |
| GET | `/channels/:id` | – | Miembros |
| PUT | `/channels/:id` | `{ name?, description? }` | Creador del canal o dueño del workspace |
| DELETE | `/channels/:id` | – | Creador del canal o dueño del workspace (borra sus mensajes) |

### Mensajes 🔒
| Método | Ruta | Body / Query | Quién |
|---|---|---|---|
| GET | `/channels/:id/messages` | `?limit=1..100&before=<fecha ISO>` | Miembros |
| POST | `/channels/:id/messages` | `{ content }` (máx. 4000) | Miembros |
| PUT | `/messages/:id` | `{ content }` | Autor |
| DELETE | `/messages/:id` | – | Autor o dueño del workspace |

## Formato de respuestas y errores

Éxito:
```json
{ "success": true, "message": "Workspace creado", "data": { "workspace": { "...": "..." } } }
```

Error (siempre el mismo formato, armado por el `errorHandler`):
```json
{
  "success": false,
  "message": "La contraseña debe tener al menos 8 caracteres",
  "details": [{ "field": "password", "message": "La contraseña debe tener al menos 8 caracteres" }]
}
```

| Código | Cuándo |
|---|---|
| 400 | Validación, id inválido, JSON mal formado, link de verificación vencido |
| 401 | Sin token, token inválido o expirado, credenciales incorrectas |
| 403 | Email sin verificar, o sin permiso sobre el recurso |
| 404 | Recurso o ruta inexistente |
| 409 | Email ya registrado, canal repetido, miembro duplicado |
| 500 | Error inesperado |

## Modelo de datos

```
User       { name, email (único), password (hash, oculto), isVerified,
             verificationToken (hash, oculto), verificationTokenExpires, timestamps }
Workspace  { name, description, owner → User,
             members: [{ user → User, role: 'owner' | 'member', joinedAt }], timestamps }
Channel    { name (único por workspace), description, workspace → Workspace, createdBy → User, timestamps }
Message    { content, channel → Channel, author → User, edited, timestamps }
```

**populate en la API**
| Endpoint | Relaciones pobladas |
|---|---|
| `GET /workspaces` | `owner` (+ `channelCount`, `memberCount`, `myRole` calculados) |
| `GET/PUT /workspaces/:id`, miembros | `owner`, `members.user` |
| `GET /workspaces/:id/channels` | `createdBy` de cada canal |
| `GET/PUT /channels/:id` | `workspace` y `createdBy` (+ `messageCount`) |
| Mensajes | `author` |

Índices: `members.user` (workspaces de un usuario), `{workspace, name}` único en canales, `{channel, createdAt}` en mensajes.

## Permisos

- Solo los **miembros** de un workspace ven sus canales y mensajes.
- El **dueño** edita/elimina el workspace, quita miembros, modera mensajes y gestiona cualquier canal.
- Quien **crea un canal** puede editarlo y eliminarlo.
- Solo el **autor** edita su mensaje.

## Colección de Postman

Archivo: [`docs/TeamChat.postman_collection.json`](docs/TeamChat.postman_collection.json) → en Postman: *Import* → elegir el archivo.

La variable `baseUrl` viene con `http://localhost:4000/api`. Para probar la API publicada cambiala por `https://tp-slack-api.vercel.app/api`.

1. Ajustá las variables de la colección (`baseUrl`, `email`, `password`).
2. Ejecutá **Auth → Register**.
3. Copiá el token del link de verificación (último segmento de la URL que llegó por email; en local también se imprime en la consola del backend) en la variable `verificationToken` y ejecutá **Verify email**.
4. Ejecutá **Login**: el JWT se guarda solo en la variable `token`, y la colección lo usa como Bearer en todas las requests.
5. Las requests de creación guardan `workspaceId`, `channelId` y `messageId` automáticamente, así que se pueden correr en orden (o con el *Collection Runner*).
6. Para **Agregar miembro** poné en `inviteEmail` el email de otro usuario ya verificado.

La carpeta *Casos de error* muestra respuestas 400, 401 y 404.

## Deploy en Vercel

La API está publicada en Vercel como una función serverless (`api/index.js`). `vercel.json` manda todas las rutas a esa función, y las variables de entorno se cargan en el panel de Vercel (nunca se sube el `.env`). La guía completa está en [`docs/DEPLOY-VERCEL.md`](docs/DEPLOY-VERCEL.md).
