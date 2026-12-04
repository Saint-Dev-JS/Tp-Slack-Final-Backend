const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const { validate } = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const v = require('../validators/auth.validators');

const router = Router();

router.post('/register', validate(v.register), authController.register);
router.get('/verify/:token', validate(v.verify), authController.verifyEmail);
router.post('/resend-verification', validate(v.resend), authController.resendVerification);
router.post('/login', validate(v.login), authController.login);
router.get('/me', authenticate, authController.me);

module.exports = router;
