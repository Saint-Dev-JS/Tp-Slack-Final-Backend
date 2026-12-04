const AppError = require('../utils/AppError');
const authService = require('../services/auth.service');

/** Exige un header "Authorization: Bearer <token>" válido y carga req.user. */
async function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw AppError.unauthorized('Falta el token de autenticación (Authorization: Bearer <token>)');
  }
  const payload = authService.verifyJwt(token);
  req.user = await authService.getUserById(payload.sub);
  next();
}

module.exports = { authenticate };
