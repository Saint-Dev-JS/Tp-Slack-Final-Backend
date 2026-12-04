const Workspace = require('../models/Workspace');

// Relaciones pobladas: dueño y usuarios miembros
const OWNER = { path: 'owner', select: 'name email' };
const MEMBERS = { path: 'members.user', select: 'name email' };

const workspaceRepository = {
  create: (data) => Workspace.create(data),
  findById: (id) => Workspace.findById(id).populate(OWNER).populate(MEMBERS),
  findByMember: (userId) =>
    Workspace.find({ 'members.user': userId }).sort({ createdAt: 1 }).populate(OWNER).populate(MEMBERS),
  updateById: (id, data) =>
    Workspace.findByIdAndUpdate(id, data, { new: true, runValidators: true }).populate(OWNER).populate(MEMBERS),
  addMember: (id, userId, role = 'member') =>
    Workspace.findByIdAndUpdate(id, { $push: { members: { user: userId, role } } }, { new: true })
      .populate(OWNER).populate(MEMBERS),
  removeMember: (id, userId) =>
    Workspace.findByIdAndUpdate(id, { $pull: { members: { user: userId } } }, { new: true })
      .populate(OWNER).populate(MEMBERS),
  deleteById: (id) => Workspace.findByIdAndDelete(id),
};

module.exports = workspaceRepository;
