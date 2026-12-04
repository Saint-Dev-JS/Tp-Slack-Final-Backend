const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Recibe un array de reglas de express-validator, las ejecuta
 * y corta la request con 400 si alguna falla.
 */
const validate = (rules) => async (req, _res, next) => {
  await Promise.all(rules.map((rule) => rule.run(req)));
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    throw AppError.badRequest(details[0].message, details);
  }
  next();
};

module.exports = { validate };
