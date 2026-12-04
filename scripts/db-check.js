#!/usr/bin/env node
/**
 * Prueba la conexión configurada en backend/.env y muestra qué hay en la base:
 * colecciones y cantidad de documentos.
 * Uso (en la carpeta backend o en la del proyecto): npm run db:check
 */
const path = require('path');

process.chdir(path.resolve(__dirname, '..'));
const env = require('../src/config/env');
const { connectDB, maskUri } = require('../src/config/db');
const mongoose = require('mongoose');

(async () => {
  console.log(`Probando ${maskUri(env.mongoUri)} …`);
  await connectDB();
  const db = mongoose.connection.db;
  const collections = (await db.listCollections().toArray()).map((c) => c.name).sort();
  if (!collections.length) console.log('La base está vacía (se crean las colecciones cuando te registrás).');
  for (const name of collections) {
    console.log(`  · ${name}: ${await db.collection(name).countDocuments()} documentos`);
  }
  await mongoose.disconnect();
  process.exit(0);
})().catch((err) => { console.error('✖', err.message); process.exit(1); });
