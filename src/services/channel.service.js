const AppError = require('../utils/AppError');
const channelRepository = require('../repositories/channel.repository');
const messageRepository = require('../repositories/message.repository');
const workspaceService = require('./workspace.service');

const normalizeName = (name) => name.trim().toLowerCase().replace(/\s+/g, '-');

const channelService = {
  /** Carga el canal y verifica que el usuario sea miembro de su workspace. */
  async getForMember(channelId, userId) {
    const channel = await channelRepository.findById(channelId);
    if (!channel) throw AppError.notFound('Canal no encontrado');
    const { workspace, role } = await workspaceService.getForMember(channel.workspace, userId);
    return { channel, workspace, role };
  },

  async listByWorkspace(workspaceId, userId) {
    await workspaceService.getForMember(workspaceId, userId);
    return channelRepository.findByWorkspace(workspaceId);
  },

  async create(workspaceId, userId, { name, description }) {
    await workspaceService.getForMember(workspaceId, userId);
    const normalized = normalizeName(name);
    if (await channelRepository.findByWorkspaceAndName(workspaceId, normalized)) {
      throw AppError.conflict(`Ya existe el canal #${normalized} en este workspace`);
    }
    return channelRepository.create({ name: normalized, description, workspace: workspaceId, createdBy: userId });
  },

  /** Detalle: canal con creador y workspace poblados + cantidad de mensajes. */
  async getById(channelId, userId) {
    await this.getForMember(channelId, userId);
    const [channel, messageCount] = await Promise.all([
      channelRepository.findByIdPopulated(channelId),
      messageRepository.countByChannel(channelId),
    ]);
    return { ...channel.toJSON(), messageCount };
  },

  async assertCanManage(channelId, userId) {
    const result = await this.getForMember(channelId, userId);
    const isCreator = result.channel.createdBy.toString() === userId.toString();
    if (!isCreator && result.role !== 'owner') {
      throw AppError.forbidden('Solo quien creó el canal o el dueño del workspace pueden modificarlo');
    }
    return result;
  },

  async update(channelId, userId, data) {
    const { channel } = await this.assertCanManage(channelId, userId);
    const changes = {};
    if (data.name !== undefined) {
      const normalized = normalizeName(data.name);
      const clash = await channelRepository.findByWorkspaceAndName(channel.workspace, normalized);
      if (clash && clash._id.toString() !== channelId.toString()) {
        throw AppError.conflict(`Ya existe el canal #${normalized} en este workspace`);
      }
      changes.name = normalized;
    }
    if (data.description !== undefined) changes.description = data.description;
    return channelRepository.updateById(channelId, changes);
  },

  async remove(channelId, userId) {
    await this.assertCanManage(channelId, userId);
    await messageRepository.deleteByChannel(channelId);
    await channelRepository.deleteById(channelId);
  },
};

module.exports = channelService;
