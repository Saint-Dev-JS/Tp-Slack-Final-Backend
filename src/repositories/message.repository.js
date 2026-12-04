const Message = require('../models/Message');

const AUTHOR_FIELDS = 'name email';

const messageRepository = {
  create: async (data) => (await Message.create(data)).populate('author', AUTHOR_FIELDS),
  findById: (id) => Message.findById(id),
  /** Devuelve los mensajes más recientes (paginado hacia atrás con "before"), en orden cronológico. */
  findByChannel: async (channelId, { limit = 50, before } = {}) => {
    const filter = { channel: channelId };
    if (before) filter.createdAt = { $lt: before };
    const docs = await Message.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('author', AUTHOR_FIELDS);
    return docs.reverse();
  },
  updateById: (id, data) =>
    Message.findByIdAndUpdate(id, data, { new: true, runValidators: true }).populate('author', AUTHOR_FIELDS),
  deleteById: (id) => Message.findByIdAndDelete(id),
  countByChannel: (channelId) => Message.countDocuments({ channel: channelId }),
  deleteByChannel: (channelId) => Message.deleteMany({ channel: channelId }),
  deleteByChannels: (channelIds) => Message.deleteMany({ channel: { $in: channelIds } }),
};

module.exports = messageRepository;
