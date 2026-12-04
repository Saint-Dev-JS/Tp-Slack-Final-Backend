const { Schema, model, Types } = require('mongoose');

const channelSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, lowercase: true, maxlength: 40 },
    description: { type: String, trim: true, maxlength: 200, default: '' },
    workspace: { type: Types.ObjectId, ref: 'Workspace', required: true, index: true },
    createdBy: { type: Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// No puede haber dos canales con el mismo nombre dentro de un workspace
channelSchema.index({ workspace: 1, name: 1 }, { unique: true });

module.exports = model('Channel', channelSchema);
