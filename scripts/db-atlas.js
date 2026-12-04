#!/usr/bin/env node
/**
 * Conecta el proyecto a MongoDB Atlas sin editar el .env a mano.
 *  1. Pide la cadena de conexión que copiaste de Atlas (Connect → Drivers).
 *  2. Si la cadena tiene "<db_password>", pide la contraseña (no se muestra al escribir)
 *     y la codifica para que funcionen los caracteres especiales.
 *  3. Prueba la conexión. Si funciona, guarda MONGO_URI en backend/.env
 *     (la URI anterior queda comentada por si querés volver).
 * Uso (en la carpeta backend o en la del proyecto): npm run db:atlas
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const backendDir = path.resolve(__dirname, '..');
const envPath = path.join(backendDir, '.env');
const mongoose = require(path.join(backendDir, 'node_modules', 'mongoose'));
const { ensureSrvDns } = require(path.join(backendDir, 'src', 'config', 'srvDns'));

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); else rl.output.write('*'.repeat(s.length ? 1 : 0)); };
    }
    rl.question(question, (answer) => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(answer.trim()); });
  });
}

const mask = (uri) => uri.replace(/\/\/([^:@/]+):[^@/]*@/, '//$1:***@');

async function main() {
  if (!fs.existsSync(envPath)) {
    console.log('No existe backend/.env. Copiá .env.example como .env (o corré "npm run setup" en la carpeta del proyecto).');
    process.exit(1);
  }
  console.log('\n=== Conectar con MongoDB Atlas ===');
  console.log('Pegá la cadena de conexión de Atlas (empieza con mongodb+srv://) y apretá Enter.');
  let uri = await ask('URI: ');
  uri = uri.replace(/^["']|["']$/g, '');
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    console.log('✖ Eso no parece una URI de MongoDB. Tiene que empezar con mongodb+srv://');
    process.exit(1);
  }

  if (/<db_username>|<username>/i.test(uri)) {
    const user = await ask('Usuario de base de datos (el de Atlas → Database Access): ');
    if (!user) { console.log('✖ No escribiste el usuario.'); process.exit(1); }
    uri = uri.replace(/<db_username>|<username>/i, encodeURIComponent(user));
  }

  if (/<db_password>|<password>/i.test(uri)) {
    const pass = await ask('Contraseña del usuario de base de datos (no se muestra): ', { hidden: true });
    if (!pass) { console.log('✖ No escribiste la contraseña.'); process.exit(1); }
    uri = uri.replace(/<db_password>|<password>/i, encodeURIComponent(pass));
  }

  console.log(`\nProbando conexión a ${mask(uri)} …`);
  try {
    await ensureSrvDns(uri);
    await mongoose.connect(uri, { dbName: 'tp-slack', serverSelectionTimeoutMS: 15000 });
    const admin = mongoose.connection.db.admin();
    await admin.ping();
    console.log(`✔ Conectado. Base de datos: "${mongoose.connection.name}"`);
    await mongoose.disconnect();
  } catch (err) {
    const msg = `${err.message} ${err.cause?.message || ''}`;
    console.log('✖ No se pudo conectar:', err.message);
    if (/auth/i.test(msg)) console.log('  → Usuario o contraseña incorrectos (Atlas → Database Access).');
    else if (/timed out|ReplicaSetNoPrimary|whitelist/i.test(msg)) console.log('  → Tu IP no está permitida: Atlas → Network Access → Add IP Address → "Allow access from anywhere".');
    else if (/querySrv|ENOTFOUND|ECONNREFUSED/i.test(msg)) console.log('  → No se pudo resolver la dirección de Atlas. Revisá que la URI esté completa, que tengas internet y probá con otra red (algunas redes bloquean MongoDB).');
    console.log('No se modificó backend/.env.');
    process.exit(1);
  }

  let env = fs.readFileSync(envPath, 'utf8');
  const previous = env.match(/^MONGO_URI=(.*)$/m)?.[1];
  const line = `MONGO_URI=${uri}`;
  if (previous !== undefined) {
    const backup = previous && previous !== uri ? `# MONGO_URI anterior: ${previous}\n` : '';
    env = env.replace(/^MONGO_URI=.*$/m, () => `${backup}${line}`);
  } else {
    env += `\n${line}\n`;
  }
  if (!/^MONGO_DB_NAME=/m.test(env)) env = env.replace(line, () => `${line}\nMONGO_DB_NAME=tp-slack`);
  fs.writeFileSync(envPath, env);
  console.log('✔ backend/.env actualizado (la URI anterior quedó comentada).');
  console.log('\nListo. Reiniciá el backend (Ctrl+C y npm run dev, o en VS Code Shift+F5 y F5).');
  console.log('Vas a ver "MongoDB Atlas conectado" en la consola. La base nueva empieza vacía: registrate de nuevo.');
}

main().catch((err) => { console.error(err); process.exit(1); });
