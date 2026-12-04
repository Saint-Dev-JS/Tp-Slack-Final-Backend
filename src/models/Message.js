const { Schema, model, Types } = require('mongoose');

const messageSchema = new Schema(
  {
    content: { type: String, required: true, trim: true, maxlength: 4000 },
    channel: { type: Types.ObjectId, ref: 'Channel', required: true },
    author: { type: Types.ObjectId, ref: 'User', required: true },
    edited: { type: Boolean, default: false },
  },
  { timestamps: true }
);

messageSchema.index({ channel: 1, createdAt: -1 });

module.exports = model('Message', messageSchema);
