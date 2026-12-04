/**
 * Punto de entrada para Vercel: toda la API corre como una función serverless.
 * vercel.json manda todas las rutas acá y pasa la ruta original en ?__path=...
 * (Vercel entrega la petición con la URL de destino, "/api"). Acá se reconstruye
 * la URL original para que Express resuelva /api/... igual que en local.
 * La conexión a MongoDB se abre en la primera petición y se reutiliza en las siguientes.
 */
const app = require('../src/app');
const { connectDB } = require('../src/config/db');

let connecting;

function restoreOriginalUrl(req) {
  const url = new URL(req.url, 'http://localhost');
  const original = url.searchParams.get('__path');
  if (original === null) return;
  url.searchParams.delete('__path');
  const query = url.searchParams.toString();
  req.url = `/${original.replace(/^\/+/, '')}${query ? `?${query}` : ''}`;
}

module.exports = async (req, res) => {
  restoreOriginalUrl(req);
  try {
    connecting = connecting || connectDB();
    await connecting;
  } catch (err) {
    connecting = undefined;
    console.error(err.message);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ success: false, message: 'No se pudo conectar a la base de datos' }));
  }
  return app(req, res);
};
