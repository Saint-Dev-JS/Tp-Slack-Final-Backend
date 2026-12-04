const { Router } = require('express');
const messageController = require('../controllers/message.controller');
const { validate } = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const v = require('../validators/common.validators');

const router = Router();
router.use(authenticate);

router.put('/:id', validate(v.messageUpdate), messageController.update);
router.delete('/:id', validate([v.mongoId()]), messageController.remove);

module.exports = router;
