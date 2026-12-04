const env = require('./config/env');
const app = require('./app');
const { connectDB } = require('./config/db');

async function start() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`API escuchando en ${env.backendUrl} (puerto ${env.port})`);
    });
  } catch (err) {
    console.error('No se pudo iniciar el servidor:', err.message);
    process.exit(1);
  }
}

start();
