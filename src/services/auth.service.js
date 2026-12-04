const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const userRepository = require('../repositories/user.repository');
const { sendMail } = require('../utils/mailer');
const { verificationEmail } = require('../utils/emailTemplates');

const SALT_ROUNDS = 10;

/** Guardamos solo el hash SHA-256 del token: si se filtra la BD, los links no sirven. */
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

function createVerificationToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return {
    token,
    hashed: hashToken(token),
    expires: new Date(Date.now() + env.emailVerificationHours * 60 * 60 * 1000),
  };
}

async function sendVerificationEmail(user, token) {
  const link = `${env.frontendUrl}/verify-email/${token}`;
  const mail = verificationEmail({ name: user.name, link, hours: env.emailVerificationHours });
  // En desarrollo mostramos el link en consola para poder probar sin revisar el correo
  if (env.nodeEnv === 'development') console.log(`[dev] Link de verificación para ${user.email}: ${link}`);
  try {
    await sendMail({ to: user.email, ...mail });
    return true;
  } catch (err) {
    console.error('No se pudo enviar el email de verificación:', err.message);
    return false;
  }
}

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

const authService = {
  async register({ name, email, password }) {
    const existing = await userRepository.findByEmail(email);
    if (existing) throw AppError.conflict('Ya existe una cuenta con ese email');

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const { token, hashed, expires } = createVerificationToken();

    const user = await userRepository.create({
      name,
      email,
      password: hashedPassword,
      verificationToken: hashed,
      verificationTokenExpires: expires,
    });

    const emailSent = await sendVerificationEmail(user, token);
    return { user, emailSent };
  },

  async verifyEmail(token) {
    const user = await userRepository.findByVerificationToken(hashToken(token));
    if (!user) throw AppError.badRequest('El link de verificación no es válido o ya fue usado');
    if (user.verificationTokenExpires < new Date()) {
      throw AppError.badRequest('El link de verificación venció. Pedí uno nuevo.');
    }
    return userRepository.updateById(user._id, {
      isVerified: true,
      $unset: { verificationToken: 1, verificationTokenExpires: 1 },
    });
  },

  async resendVerification(email) {
    const user = await userRepository.findByEmail(email);
    // Respuesta genérica para no revelar qué emails están registrados
    if (!user || user.isVerified) return;
    const { token, hashed, expires } = createVerificationToken();
    await userRepository.updateById(user._id, { verificationToken: hashed, verificationTokenExpires: expires });
    await sendVerificationEmail(user, token);
  },

  async login({ email, password }) {
    const user = await userRepository.findByEmailWithPassword(email);
    const valid = user && (await bcrypt.compare(password, user.password));
    if (!valid) throw AppError.unauthorized('Email o contraseña incorrectos');
    if (!user.isVerified) {
      throw new AppError('Tenés que verificar tu email antes de iniciar sesión', 403, { code: 'EMAIL_NOT_VERIFIED' });
    }
    return { token: signToken(user), user };
  },

  verifyJwt(token) {
    try {
      return jwt.verify(token, env.jwtSecret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') throw AppError.unauthorized('La sesión expiró, volvé a iniciar sesión');
      throw AppError.unauthorized('Token inválido');
    }
  },

  async getUserById(id) {
    const user = await userRepository.findById(id);
    if (!user) throw AppError.unauthorized('El usuario del token ya no existe');
    return user;
  },
};

module.exports = authService;
