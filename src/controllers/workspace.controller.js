const workspaceService = require('../services/workspace.service');

const workspaceController = {
  async list(req, res) {
    const workspaces = await workspaceService.listForUser(req.user._id);
    res.json({ success: true, data: { workspaces } });
  },

  async create(req, res) {
    const workspace = await workspaceService.create(req.user._id, req.body);
    res.status(201).json({ success: true, message: 'Workspace creado', data: { workspace } });
  },

  async getById(req, res) {
    const workspace = await workspaceService.getById(req.params.id, req.user._id);
    res.json({ success: true, data: { workspace } });
  },

  async update(req, res) {
    const workspace = await workspaceService.update(req.params.id, req.user._id, req.body);
    res.json({ success: true, message: 'Workspace actualizado', data: { workspace } });
  },

  async remove(req, res) {
    await workspaceService.remove(req.params.id, req.user._id);
    res.json({ success: true, message: 'Workspace eliminado' });
  },

  async addMember(req, res) {
    const workspace = await workspaceService.addMember(req.params.id, req.user._id, req.body.email);
    res.status(201).json({ success: true, message: 'Miembro agregado', data: { workspace } });
  },

  async removeMember(req, res) {
    const workspace = await workspaceService.removeMember(req.params.id, req.user._id, req.params.userId);
    res.json({ success: true, message: 'Miembro quitado', data: { workspace } });
  },
};

module.exports = workspaceController;
