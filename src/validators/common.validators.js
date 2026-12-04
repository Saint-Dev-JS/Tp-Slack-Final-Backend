const { body, param, query } = require('express-validator');

const mongoId = (name = 'id') => param(name).isMongoId().withMessage(`El parámetro ${name} no es un id válido`);

const workspaceCreate = [
  body('name').trim().notEmpty().withMessage('El nombre del workspace es obligatorio')
    .isLength({ max: 50 }).withMessage('El nombre no puede superar 50 caracteres'),
  body('description').optional().trim().isLength({ max: 200 }).withMessage('La descripción no puede superar 200 caracteres'),
];

const workspaceUpdate = [
  mongoId(),
  body('name').optional().trim().notEmpty().withMessage('El nombre no puede quedar vacío')
    .isLength({ max: 50 }).withMessage('El nombre no puede superar 50 caracteres'),
  body('description').optional().trim().isLength({ max: 200 }).withMessage('La descripción no puede superar 200 caracteres'),
];

const addMember = [
  mongoId(),
  body('email').trim().isEmail().withMessage('El email no es válido').normalizeEmail({ gmail_remove_dots: false }),
];

const channelName = (optional) => {
  const chain = body('name');
  return (optional ? chain.optional() : chain)
    .trim().notEmpty().withMessage('El nombre del canal es obligatorio')
    .isLength({ max: 40 }).withMessage('El nombre del canal no puede superar 40 caracteres')
    .matches(/^[a-zA-Z0-9áéíóúñÁÉÍÓÚÑ _-]+$/).withMessage('El nombre del canal solo puede tener letras, números, espacios, - y _');
};

const channelCreate = [
  mongoId(),
  channelName(false),
  body('description').optional().trim().isLength({ max: 200 }).withMessage('La descripción no puede superar 200 caracteres'),
];

const channelUpdate = [
  mongoId(),
  channelName(true),
  body('description').optional().trim().isLength({ max: 200 }).withMessage('La descripción no puede superar 200 caracteres'),
];

const messageContent = body('content').isString().withMessage('El mensaje es obligatorio')
  .trim().notEmpty().withMessage('El mensaje no puede estar vacío')
  .isLength({ max: 4000 }).withMessage('El mensaje no puede superar 4000 caracteres');

const messageList = [
  mongoId(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit debe estar entre 1 y 100').toInt(),
  query('before').optional().isISO8601().withMessage('before debe ser una fecha ISO').toDate(),
];

module.exports = {
  mongoId,
  workspaceCreate,
  workspaceUpdate,
  addMember,
  removeMember: [mongoId(), mongoId('userId')],
  channelCreate,
  channelUpdate,
  messageCreate: [mongoId(), messageContent],
  messageUpdate: [mongoId(), messageContent],
  messageList,
};
