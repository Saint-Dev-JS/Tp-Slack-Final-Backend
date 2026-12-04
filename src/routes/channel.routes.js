const { Router } = require('express');
const channelController = require('../controllers/channel.controller');
const messageController = require('../controllers/message.controller');
const { validate } = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const v = require('../validators/common.validators');

const router = Router();
router.use(authenticate);

router.get('/:id', validate([v.mongoId()]), channelController.getById);
router.put('/:id', validate(v.channelUpdate), channelController.update);
router.delete('/:id', validate([v.mongoId()]), channelController.remove);

router.get('/:id/messages', validate(v.messageList), messageController.listByChannel);
router.post('/:id/messages', validate(v.messageCreate), messageController.create);

module.exports = router;
