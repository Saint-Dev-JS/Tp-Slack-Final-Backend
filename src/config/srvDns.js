const dns = require('dns');

/**
 * Las URIs de Atlas (mongodb+srv://) necesitan una consulta DNS de tipo SRV.
 * En algunas PCs con Windows (o con ciertos routers/proveedores) el DNS del sistema
 * rechaza esa consulta y Node falla con "querySrv ECONNREFUSED".
 * Si pasa eso, se usan los DNS públicos de Google y Cloudflare para resolverla.
 */
async function ensureSrvDns(uri) {
  if (!uri || !uri.startsWith('mongodb+srv://')) return;
  const host = uri.replace(/^mongodb\+srv:\/\/([^@/]*@)?/, '').split(/[/?]/)[0];
  try {
    await dns.promises.resolveSrv(`_mongodb._tcp.${host}`);
  } catch {
    dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
    console.log('ℹ El DNS de tu red no resolvió la dirección de Atlas: se usan los DNS públicos 8.8.8.8 / 1.1.1.1.');
  }
}

module.exports = { ensureSrvDns };
