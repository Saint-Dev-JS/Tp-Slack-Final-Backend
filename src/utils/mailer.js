const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporterPromise;

/**
 * Crea el transporter de nodemailer una sola vez.
 * Si no hay SMTP configurado (desarrollo), usa una cuenta de prueba de Ethereal.
 */
function getTransporter() {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (env.smtp.host) {
        return nodemailer.createTransport({
          host: env.smtp.host,
          port: env.smtp.port,
          secure: env.smtp.secure,
          auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
        });
      }
      if (env.nodeEnv === 'test') {
        return nodemailer.createTransport({ jsonTransport: true });
      }
      try {
        const testAccount = await nodemailer.createTestAccount();
        console.log('SMTP no configurado: usando cuenta de prueba Ethereal', testAccount.user);
        return nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          auth: { user: testAccount.user, pass: testAccount.pass },
        });
      } catch (err) {
        console.warn('SMTP no configurado y Ethereal no disponible: los emails no se envían, solo se registran.', err.message);
        return nodemailer.createTransport({ jsonTransport: true });
      }
    })();
  }
  return transporterPromise;
}

async function sendMail({ to, subject, html, text }) {
  const transporter = await getTransporter();
  const info = await transporter.sendMail({ from: env.mailFrom, to, subject, html, text });
  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) console.log(`Vista previa del email: ${preview}`);
  return info;
}

module.exports = { sendMail };
