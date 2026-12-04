const { Router } = require('express');
const workspaceController = require('../controllers/workspace.controller');
const channelController = require('../controllers/channel.controller');
const { validate } = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const v = require('../validators/common.validators');

const router = Router();
router.use(authenticate);

router.get('/', workspaceController.list);
router.post('/', validate(v.workspaceCreate), workspaceController.create);
router.get('/:id', validate([v.mongoId()]), workspaceController.getById);
router.put('/:id', validate(v.workspaceUpdate), workspaceController.update);
router.delete('/:id', validate([v.mongoId()]), workspaceController.remove);

router.post('/:id/members', validate(v.addMember), workspaceController.addMember);
router.delete('/:id/members/:userId', validate(v.removeMember), workspaceController.removeMember);

router.get('/:id/channels', validate([v.mongoId()]), channelController.listByWorkspace);
router.post('/:id/channels', validate(v.channelCreate), channelController.create);

module.exports = router;
