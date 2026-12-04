const AppError = require('../utils/AppError');
const workspaceRepository = require('../repositories/workspace.repository');
const channelRepository = require('../repositories/channel.repository');
const messageRepository = require('../repositories/message.repository');
const userRepository = require('../repositories/user.repository');

const idOf = (ref) => (ref && ref._id ? ref._id : ref).toString();

function findMember(workspace, userId) {
  return workspace.members.find((m) => idOf(m.user) === userId.toString());
}

const workspaceService = {
  /** Carga el workspace y verifica que el usuario sea miembro. La usan también los otros services. */
  async getForMember(workspaceId, userId) {
    const workspace = await workspaceRepository.findById(workspaceId);
    if (!workspace) throw AppError.notFound('Workspace no encontrado');
    const member = findMember(workspace, userId);
    if (!member) throw AppError.forbidden('No sos miembro de este workspace');
    return { workspace, role: member.role };
  },

  async getForOwner(workspaceId, userId) {
    const result = await this.getForMember(workspaceId, userId);
    if (result.role !== 'owner') throw AppError.forbidden('Solo el dueño del workspace puede hacer esto');
    return result;
  },

  /** Listado: cada workspace con su dueño poblado y contadores para mostrar en las tarjetas. */
  async listForUser(userId) {
    const workspaces = await workspaceRepository.findByMember(userId);
    return Promise.all(workspaces.map(async (w) => ({
      ...w.toJSON(),
      memberCount: w.members.length,
      channelCount: await channelRepository.countByWorkspace(w._id),
      myRole: findMember(w, userId).role,
    })));
  },

  async create(userId, { name, description }) {
    const workspace = await workspaceRepository.create({
      name,
      description,
      owner: userId,
      members: [{ user: userId, role: 'owner' }],
    });
    // Todo workspace arranca con un canal #general
    await channelRepository.create({ name: 'general', description: 'Canal general del equipo', workspace: workspace._id, createdBy: userId });
    return workspaceRepository.findById(workspace._id);
  },

  async getById(workspaceId, userId) {
    const { workspace } = await this.getForMember(workspaceId, userId);
    return workspace;
  },

  async update(workspaceId, userId, data) {
    await this.getForOwner(workspaceId, userId);
    const changes = {};
    if (data.name !== undefined) changes.name = data.name;
    if (data.description !== undefined) changes.description = data.description;
    return workspaceRepository.updateById(workspaceId, changes);
  },

  async remove(workspaceId, userId) {
    await this.getForOwner(workspaceId, userId);
    const channelIds = await channelRepository.findIdsByWorkspace(workspaceId);
    await messageRepository.deleteByChannels(channelIds);
    await channelRepository.deleteByWorkspace(workspaceId);
    await workspaceRepository.deleteById(workspaceId);
  },

  async addMember(workspaceId, userId, email) {
    const { workspace } = await this.getForMember(workspaceId, userId);
    const invited = await userRepository.findByEmail(email);
    if (!invited) throw AppError.notFound('No hay ningún usuario registrado con ese email');
    if (!invited.isVerified) throw AppError.badRequest('Ese usuario todavía no verificó su email');
    if (findMember(workspace, invited._id)) throw AppError.conflict('Ese usuario ya es miembro del workspace');
    return workspaceRepository.addMember(workspaceId, invited._id);
  },

  async removeMember(workspaceId, userId, memberId) {
    const { workspace, role } = await this.getForMember(workspaceId, userId);
    const target = findMember(workspace, memberId);
    if (!target) throw AppError.notFound('Ese usuario no es miembro del workspace');
    if (target.role === 'owner') throw AppError.badRequest('El dueño no puede salir del workspace; eliminá el workspace');
    const isSelf = memberId.toString() === userId.toString();
    if (!isSelf && role !== 'owner') throw AppError.forbidden('Solo el dueño puede quitar a otros miembros');
    return workspaceRepository.removeMember(workspaceId, memberId);
  },
};

module.exports = workspaceService;
