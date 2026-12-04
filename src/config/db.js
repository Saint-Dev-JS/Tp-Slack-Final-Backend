const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const env = require('./env');
const { ensureSrvDns } = require('./srvDns');

/**
 * Si MONGO_URI=memory se levanta un MongoDB embebido (mongodb-memory-server)
 * que guarda los datos en backend/.mongo-data. Sirve para desarrollar sin instalar MongoDB.
 * Para usar un MongoDB real (local o Atlas) poné su URI en MONGO_URI.
 */
async function resolveUri(uri) {
  if (uri !== 'memory') return uri;
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const dbPath = path.resolve(__dirname, '../../.mongo-data');
  fs.mkdirSync(dbPath, { recursive: true });
  console.log('Iniciando MongoDB embebido (la primera vez descarga el motor, puede tardar)…');
  const server = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger', port: 27018 },
  });
  const stop = async () => { await mongoose.disconnect(); await server.stop({ doCleanup: false }); process.exit(0); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  return server.getUri();
}

/** Oculta usuario y contraseña de una URI para poder mostrarla en los logs. */
function maskUri(uri) {
  return uri.replace(/\/\/([^@/]+)@/, '//***:***@');
}

/** Traduce los errores de conexión más comunes (sobre todo de Atlas) a un mensaje claro. */
function explain(err, uri) {
  const msg = `${err.message} ${err.cause?.message || ''}`;
  if (/bad auth|authentication failed|auth failed/i.test(msg)) {
    return 'Usuario o contraseña incorrectos. Revisá el usuario de base de datos en Atlas (Database Access) y volvé a pegar la URI con "npm run db:atlas".';
  }
  if (/whitelist|IP.*not.*allowed|ReplicaSetNoPrimary|Server selection timed out|ETIMEDOUT/i.test(msg) && uri.startsWith('mongodb+srv')) {
    return 'No se pudo llegar al cluster de Atlas. Lo más común: tu IP no está permitida. En Atlas andá a Network Access → Add IP Address → "Allow access from anywhere" (0.0.0.0/0) o "Add current IP address".';
  }
  if (/<db_username>|<db_password>|<username>|<password>/i.test(uri)) {
    return 'La URI todavía tiene <db_username> o <db_password>. Corré "npm run db:atlas" y completá usuario y contraseña.';
  }
  if (/querySrv|ENOTFOUND|EREFUSED/i.test(msg)) {
    return 'No se encontró el servidor. Revisá que la URI esté bien copiada (debe empezar con mongodb+srv:// y terminar en .mongodb.net) y que tengas internet.';
  }
  if (/ECONNREFUSED/i.test(msg)) {
    return `No hay un MongoDB escuchando en ${maskUri(uri)}. Iniciá MongoDB o usá Atlas con "npm run db:atlas".`;
  }
  return err.message;
}

async function connectDB(uri = env.mongoUri) {
  // En Vercel la misma instancia atiende varias peticiones: si ya hay conexión, se reutiliza
  if (mongoose.connection.readyState === 1) return;
  const realUri = await resolveUri(uri);
  await ensureSrvDns(realUri);
  try {
    // La URI que copia Atlas no trae nombre de base: en ese caso se usa MONGO_DB_NAME (por defecto "tp-slack")
    const uriHasDb = /^mongodb(\+srv)?:\/\/[^/]+\/[^?/]+/.test(realUri);
    const dbName = env.mongoDbName || (uriHasDb ? undefined : 'tp-slack');
    await mongoose.connect(realUri, { dbName, serverSelectionTimeoutMS: 10000 });
  } catch (err) {
    throw new Error(`No se pudo conectar a MongoDB. ${explain(err, realUri)}`);
  }
  const { host, name } = mongoose.connection;
  const where = realUri.startsWith('mongodb+srv') ? 'MongoDB Atlas' : 'MongoDB';
  console.log(`${where} conectado: base "${name}" en ${host}`);
}

module.exports = { connectDB, maskUri };
