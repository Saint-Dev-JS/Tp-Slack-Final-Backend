const Channel = require('../models/Channel');

// Relaciones que se devuelven "pobladas" (populate) en las respuestas
const CREATOR = { path: 'createdBy', select: 'name email' };
const WORKSPACE = { path: 'workspace', select: 'name description owner' };

const channelRepository = {
  create: async (data) => (await Channel.create(data)).populate(CREATOR),
  /** Sin populate: lo usan los services para chequear permisos con los ids crudos. */
  findById: (id) => Channel.findById(id),
  /** Con populate del creador y del workspace: para la pantalla de detalle. */
  findByIdPopulated: (id) => Channel.findById(id).populate(CREATOR).populate(WORKSPACE),
  findByWorkspace: (workspaceId) => Channel.find({ workspace: workspaceId }).sort({ name: 1 }).populate(CREATOR),
  findByWorkspaceAndName: (workspaceId, name) => Channel.findOne({ workspace: workspaceId, name: name.toLowerCase() }),
  updateById: (id, data) =>
    Channel.findByIdAndUpdate(id, data, { new: true, runValidators: true }).populate(CREATOR).populate(WORKSPACE),
  deleteById: (id) => Channel.findByIdAndDelete(id),
  countByWorkspace: (workspaceId) => Channel.countDocuments({ workspace: workspaceId }),
  findIdsByWorkspace: async (workspaceId) => (await Channel.find({ workspace: workspaceId }).select('_id')).map((c) => c._id),
  deleteByWorkspace: (workspaceId) => Channel.deleteMany({ workspace: workspaceId }),
};

module.exports = channelRepository;
