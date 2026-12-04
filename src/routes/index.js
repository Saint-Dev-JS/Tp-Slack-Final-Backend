const { Router } = require('express');

const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, message: 'API funcionando' }));
router.use('/auth', require('./auth.routes'));
router.use('/workspaces', require('./workspace.routes'));
router.use('/channels', require('./channel.routes'));
router.use('/messages', require('./message.routes'));

module.exports = router;
