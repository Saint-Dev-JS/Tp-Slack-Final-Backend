# Publicar el TP en Vercel

Se publican **dos proyectos** en Vercel, los dos desde la misma carpeta:

| Proyecto | Carpeta | Qué es | URL de ejemplo |
|---|---|---|---|
| API | `backend/` | Express como función serverless | `https://slack-tp-api.vercel.app` |
| Web | `frontend/` | React (Vite) | `https://slack-tp-web.vercel.app` |

La base sigue siendo la de MongoDB Atlas y los emails salen por Gmail, igual que en tu PC.
No hace falta GitHub: se sube con la herramienta de Vercel desde la terminal de VS Code.

> ⚠️ El archivo `backend/.env` **no se sube** (está en `.vercelignore` y `.gitignore`). Los valores se cargan a mano en Vercel, en el paso 3.

---

## 1. Atlas: permitir conexiones desde Vercel

Vercel no tiene una IP fija, así que Atlas tiene que aceptar cualquiera.

1. Entrá a [cloud.mongodb.com](https://cloud.mongodb.com) → tu proyecto → **Network Access**.
2. Si no está, **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`) → **Confirm**.

La base sigue protegida por el usuario y la contraseña de la URI.

## 2. Crear la cuenta de Vercel

Entrá a [vercel.com/signup](https://vercel.com/signup) y creá una cuenta **Hobby** (gratis). Podés entrar con tu email.

## 3. Publicar la API (backend)

En la terminal de VS Code, parado en la carpeta del proyecto:

```bash
cd backend
npx vercel
```

- La primera vez pide iniciar sesión: elegí la misma forma que usaste para crear la cuenta y confirmá en el navegador.
- Respondé así:
  - *Set up and deploy?* → **Y**
  - *Which scope?* → tu cuenta (Enter)
  - *Link to existing project?* → **N**
  - *Project name?* → `slack-tp-api` (o el que quieras)
  - *In which directory is your code located?* → `./` (Enter)
  - *Want to modify these settings?* → **N**

Va a fallar o devolver error 500 al abrirlo: es normal, todavía no tiene las variables.

### Cargar las variables

1. Entrá a [vercel.com/dashboard](https://vercel.com/dashboard) → proyecto **slack-tp-api** → **Settings** → **Environment Variables**.
2. Abrí `backend/.env` en VS Code, copiá todo y **pegalo en el campo "Key"**: Vercel separa cada línea en una variable.
3. Antes de guardar, ajustá estas:

| Variable | Valor en Vercel |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | uno nuevo y largo (ver abajo) |
| `FRONTEND_URL` | por ahora `http://localhost:5173` (se cambia en el paso 5) |
| `BACKEND_URL` | la URL de la API, ej. `https://slack-tp-api.vercel.app` |
| `PORT` | borrala, no hace falta |

Deben quedar también `MONGO_URI`, `MONGO_DB_NAME`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` y `MAIL_FROM` con los mismos valores que en tu PC.

Para generar un `JWT_SECRET` nuevo, corré en la terminal y copiá lo que imprime:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

4. **Save**. Después, en la terminal (todavía en `backend`):

```bash
npx vercel --prod
```

5. Probalo: abrí `https://TU-API.vercel.app/api/health` en el navegador. Tiene que decir `"API funcionando"`.

> La URL de la API es la que aparece en **Domains** dentro del proyecto (la corta, sin letras raras). Si `slack-tp-api` ya estaba tomado, Vercel le agrega algo al final.

## 4. Publicar la web (frontend)

```bash
cd ../frontend
npx vercel
```

Mismas respuestas, con nombre `slack-tp-web`. Vercel detecta solo que es un proyecto Vite.

Después, en el dashboard → **slack-tp-web** → **Settings** → **Environment Variables**, agregá:

| Variable | Valor |
|---|---|
| `VITE_API_URL` | `https://TU-API.vercel.app/api` (con `/api` al final) |

**Save** y publicá la versión final:

```bash
npx vercel --prod
```

## 5. Conectar la API con la web

Volvé a **slack-tp-api** → **Settings** → **Environment Variables** y cambiá:

| Variable | Valor |
|---|---|
| `FRONTEND_URL` | `https://TU-WEB.vercel.app,http://localhost:5173` |

La primera URL es la que va en el link del email de verificación; la segunda deja seguir probando en tu PC.

Volvé a publicar la API para que tome el cambio:

```bash
cd ../backend
npx vercel --prod
```

## 6. Probar todo

1. Abrí `https://TU-WEB.vercel.app` en una ventana de incógnito.
2. Registrate con un email real → te llega el email → tocá el link → se abre la web publicada y la cuenta queda verificada.
3. Iniciá sesión, creá un workspace, un canal y mandá un mensaje.

**Al profesor le pasás solo la URL de la web** (`https://TU-WEB.vercel.app`).

---

## Si algo falla

| Qué ves | Qué hacer |
|---|---|
| La web dice "Failed to fetch" o error de red | `VITE_API_URL` mal escrita o sin `/api`. Corregila y `npx vercel --prod` en `frontend`. |
| En la consola del navegador aparece "CORS" | `FRONTEND_URL` en la API no coincide con la URL de la web. Corregila y `npx vercel --prod` en `backend`. |
| `/api/health` responde "No se pudo conectar a la base de datos" | Falta `0.0.0.0/0` en Atlas (paso 1) o `MONGO_URI` está mal copiada. |
| El link del email abre `localhost` | `FRONTEND_URL` todavía no tiene la URL de Vercel primero (paso 5). |
| No llega el email | Revisá Spam y que `SMTP_USER` y `SMTP_PASS` estén iguales que en tu `.env`. |
| Al recargar una página da 404 | Falta `frontend/vercel.json` (viene con el proyecto, no lo borres). |
| Ver los errores del servidor | Proyecto **slack-tp-api** → **Logs**. |

## Qué se agregó al proyecto para esto

- `backend/api/index.js`: entrada para Vercel; reutiliza la conexión a MongoDB entre peticiones.
- `backend/vercel.json`: manda todas las rutas a esa función y no instala `mongodb-memory-server` (solo se usa en local).
- `frontend/vercel.json`: hace que `/login`, `/verify-email/...` y las demás rutas de React funcionen al recargar.
- `.vercelignore` en las dos carpetas: evita subir `.env` y `node_modules`.
- `FRONTEND_URL` acepta varias URLs separadas por coma y tolera la barra final.
