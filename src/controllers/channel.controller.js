const channelService = require('../services/channel.service');

const channelController = {
  async listByWorkspace(req, res) {
    const channels = await channelService.listByWorkspace(req.params.id, req.user._id);
    res.json({ success: true, data: { channels } });
  },

  async create(req, res) {
    const channel = await channelService.create(req.params.id, req.user._id, req.body);
    res.status(201).json({ success: true, message: 'Canal creado', data: { channel } });
  },

  async getById(req, res) {
    const channel = await channelService.getById(req.params.id, req.user._id);
    res.json({ success: true, data: { channel } });
  },

  async update(req, res) {
    const channel = await channelService.update(req.params.id, req.user._id, req.body);
    res.json({ success: true, message: 'Canal actualizado', data: { channel } });
  },

  async remove(req, res) {
    await channelService.remove(req.params.id, req.user._id);
    res.json({ success: true, message: 'Canal eliminado' });
  },
};

module.exports = channelController;
