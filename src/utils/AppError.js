/** Error de negocio con código HTTP. Lo lanzan los services y lo atrapa el errorHandler. */
class AppError extends Error {
  constructor(message, statusCode = 400, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }

  static badRequest(msg, details) { return new AppError(msg, 400, details); }
  static unauthorized(msg = 'No autenticado') { return new AppError(msg, 401); }
  static forbidden(msg = 'No tenés permiso para esta acción') { return new AppError(msg, 403); }
  static notFound(msg = 'Recurso no encontrado') { return new AppError(msg, 404); }
  static conflict(msg) { return new AppError(msg, 409); }
}

module.exports = AppError;
