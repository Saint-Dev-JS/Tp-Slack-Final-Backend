#!/usr/bin/env node
/**
 * Configura el envío real de emails (verificación de cuenta) con Gmail,
 * sin editar el .env a mano.
 *  1. Pide tu dirección de Gmail y la "contraseña de aplicación" de 16 letras
 *     (no se muestra al escribir; NO es tu contraseña normal de Gmail).
 *  2. Prueba la conexión con Gmail y te manda un email de prueba a vos mismo.
 *  3. Si funciona, guarda SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS y MAIL_FROM en backend/.env.
 * Uso (en la carpeta backend o en la del proyecto): npm run mail:gmail
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const backendDir = path.resolve(__dirname, '..');
const envPath = path.join(backendDir, '.env');
const nodemailer = require(path.join(backendDir, 'node_modules', 'nodemailer'));

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); else rl.output.write(s.length ? '*' : ''); };
    }
    rl.question(question, (answer) => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(answer.trim()); });
  });
}

function setVar(env, key, value) {
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, 'm');
  return re.test(env) ? env.replace(re, () => line) : `${env.trimEnd()}\n${line}\n`;
}

async function main() {
  if (!fs.existsSync(envPath)) {
    console.log('No existe backend/.env. Copiá .env.example como .env (o corré "npm run setup" en la carpeta del proyecto).');
    process.exit(1);
  }
  console.log('\n=== Configurar emails con Gmail ===');
  const user = (await ask('Tu dirección de Gmail: ')).toLowerCase();
  if (!/^[^\s@]+@(gmail|googlemail)\.com$/.test(user)) {
    console.log('✖ Tiene que ser una dirección @gmail.com');
    process.exit(1);
  }
  console.log('Ahora la contraseña de aplicación de 16 letras (Cuenta de Google → Seguridad → Contraseñas de aplicaciones).');
  const show = (await ask('¿Querés ver la contraseña mientras la pegás? (s/N): ')).toLowerCase().startsWith('s');
  const raw = await ask(show ? 'Contraseña de aplicación: ' : 'Contraseña de aplicación (no se muestra): ', { hidden: !show });
  // Las contraseñas de aplicación son 16 letras minúsculas: se descartan espacios, guiones
  // y cualquier carácter invisible que se haya colado al copiar/pegar.
  const pass = raw.toLowerCase().replace(/[^a-z]/g, '');
  if (raw.replace(/\s+/g, '').length !== pass.length) {
    console.log(`ℹ Se quitaron ${raw.replace(/\s+/g, '').length - pass.length} caracteres que no eran letras (no forman parte de la contraseña de aplicación).`);
  }
  if (pass.length !== 16) {
    console.log(`✖ La contraseña de aplicación tiene 16 letras (llegaron ${pass.length}). No uses tu contraseña normal de Gmail.`);
    process.exit(1);
  }
  console.log(`Cuenta: ${user} · contraseña: ${pass.slice(0, 2)}${'*'.repeat(12)}${pass.slice(-2)} (16 letras)`);

  const transporter = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
  console.log('\nProbando la conexión con Gmail…');
  try {
    await transporter.verify();
    await transporter.sendMail({
      from: `"Slack TP" <${user}>`,
      to: user,
      subject: 'Prueba: los emails del TP ya funcionan ✔',
      text: 'Si te llegó este email, el envío de verificaciones del TP está bien configurado.',
    });
    console.log(`✔ Conectado. Te mandé un email de prueba a ${user} (mirá también en Spam).`);
  } catch (err) {
    console.log('✖ Gmail rechazó la conexión:', err.message);
    if (/Username and Password not accepted|Invalid login|535/i.test(err.message)) {
      console.log('  → Gmail no aceptó ese par cuenta + contraseña. Lo más común:');
      console.log(`    1. La contraseña de aplicación se creó en OTRA cuenta de Google: arriba a la derecha de myaccount.google.com/apppasswords tiene que estar ${user}.`);
      console.log('    2. Es una cuenta de la facultad o del trabajo: esas suelen tener bloqueadas las contraseñas de aplicación. Usá una cuenta @gmail.com personal.');
      console.log('    3. Cambiaste la contraseña de Google después de crearla: eso borra las contraseñas de aplicación. Creá una nueva.');
    } else if (/ETIMEDOUT|ECONNREFUSED|ENOTFOUND/i.test(err.message)) {
      console.log('  → Tu red bloquea el puerto 465 de Gmail. Probá con otra red.');
    }
    console.log('No se modificó backend/.env.');
    process.exit(1);
  }

  let env = fs.readFileSync(envPath, 'utf8');
  env = setVar(env, 'SMTP_HOST', 'smtp.gmail.com');
  env = setVar(env, 'SMTP_PORT', '465');
  env = setVar(env, 'SMTP_SECURE', 'true');
  env = setVar(env, 'SMTP_USER', user);
  env = setVar(env, 'SMTP_PASS', pass);
  env = setVar(env, 'MAIL_FROM', `"Slack TP <${user}>"`);
  fs.writeFileSync(envPath, env);
  console.log('✔ backend/.env actualizado.');
  console.log('\nListo. Reiniciá el backend (Ctrl+C y npm run dev, o en VS Code Shift+F5 y F5).');
  console.log('Desde ahora, cada persona que se registre recibe el email con el link para activar su cuenta.');
}

main().catch((err) => { console.error(err); process.exit(1); });
