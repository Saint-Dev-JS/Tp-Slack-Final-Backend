const authService = require('../services/auth.service');

const authController = {
  async register(req, res) {
    const { name, email, password } = req.body;
    const { user, emailSent } = await authService.register({ name, email, password });
    res.status(201).json({
      success: true,
      message: emailSent
        ? 'Cuenta creada. Te enviamos un email para verificarla.'
        : 'Cuenta creada, pero no pudimos enviar el email. Pedí que te lo reenviemos.',
      data: { user, emailSent },
    });
  },

  async verifyEmail(req, res) {
    const user = await authService.verifyEmail(req.params.token);
    res.json({ success: true, message: 'Email verificado. Ya podés iniciar sesión.', data: { user } });
  },

  async resendVerification(req, res) {
    await authService.resendVerification(req.body.email);
    res.json({
      success: true,
      message: 'Si el email está registrado y sin verificar, te enviamos un nuevo link.',
    });
  },

  async login(req, res) {
    const { token, user } = await authService.login(req.body);
    res.json({ success: true, message: 'Sesión iniciada', data: { token, user } });
  },

  me(req, res) {
    res.json({ success: true, data: { user: req.user } });
  },
};

module.exports = authController;
