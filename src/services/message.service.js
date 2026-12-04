const AppError = require('../utils/AppError');
const messageRepository = require('../repositories/message.repository');
const channelService = require('./channel.service');

const messageService = {
  async listByChannel(channelId, userId, { limit, before }) {
    await channelService.getForMember(channelId, userId);
    return messageRepository.findByChannel(channelId, { limit, before });
  },

  async create(channelId, userId, content) {
    await channelService.getForMember(channelId, userId);
    return messageRepository.create({ content, channel: channelId, author: userId });
  },

  async getOwnedOrManageable(messageId, userId, { allowWorkspaceOwner }) {
    const message = await messageRepository.findById(messageId);
    if (!message) throw AppError.notFound('Mensaje no encontrado');
    const { role } = await channelService.getForMember(message.channel, userId);
    const isAuthor = message.author.toString() === userId.toString();
    if (!isAuthor && !(allowWorkspaceOwner && role === 'owner')) {
      throw AppError.forbidden('Solo el autor puede modificar este mensaje');
    }
    return message;
  },

  async update(messageId, userId, content) {
    await this.getOwnedOrManageable(messageId, userId, { allowWorkspaceOwner: false });
    return messageRepository.updateById(messageId, { content, edited: true });
  },

  async remove(messageId, userId) {
    // El dueño del workspace puede moderar (borrar) mensajes ajenos
    await this.getOwnedOrManageable(messageId, userId, { allowWorkspaceOwner: true });
    await messageRepository.deleteById(messageId);
  },
};

module.exports = messageService;
