const { matchedData } = require('express-validator');
const messageService = require('../services/message.service');

const messageController = {
  async listByChannel(req, res) {
    const { limit = 50, before } = matchedData(req, { locations: ['query'] });
    const messages = await messageService.listByChannel(req.params.id, req.user._id, { limit, before });
    res.json({ success: true, data: { messages } });
  },

  async create(req, res) {
    const message = await messageService.create(req.params.id, req.user._id, req.body.content);
    res.status(201).json({ success: true, message: 'Mensaje enviado', data: { message } });
  },

  async update(req, res) {
    const message = await messageService.update(req.params.id, req.user._id, req.body.content);
    res.json({ success: true, message: 'Mensaje editado', data: { message } });
  },

  async remove(req, res) {
    await messageService.remove(req.params.id, req.user._id);
    res.json({ success: true, message: 'Mensaje eliminado' });
  },
};

module.exports = messageController;
