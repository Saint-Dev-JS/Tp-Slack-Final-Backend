const { body, param } = require('express-validator');

const email = body('email').trim().notEmpty().withMessage('El email es obligatorio')
  .bail().isEmail().withMessage('El email no es válido').normalizeEmail({ gmail_remove_dots: false });

const register = [
  body('name').trim().notEmpty().withMessage('El nombre es obligatorio')
    .isLength({ max: 60 }).withMessage('El nombre no puede superar 60 caracteres'),
  email,
  body('password')
    .isString().withMessage('La contraseña es obligatoria')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
    .matches(/[A-Za-z]/).withMessage('La contraseña debe tener al menos una letra')
    .matches(/\d/).withMessage('La contraseña debe tener al menos un número'),
];

const login = [
  email,
  body('password').isString().notEmpty().withMessage('La contraseña es obligatoria'),
];

const resend = [email];

const verify = [param('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Token de verificación inválido')];

module.exports = { register, login, resend, verify };
