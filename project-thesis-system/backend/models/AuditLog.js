const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User' },
    actorRole: String,
    action: { type: String, required: true, index: true },
    entityType: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId },
    meta: Schema.Types.Mixed,
    ip: String,
    userAgent: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
schema.index({ entityType: 1, entityId: 1 });
schema.index({ actor: 1, createdAt: -1 });

// Append-only: block updates and deletes at the model level.
const block = function () { throw new Error('AuditLog is append-only'); };
['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'deleteOne', 'deleteMany', 'findOneAndDelete'].forEach((op) => schema.pre(op, block));

module.exports = model('AuditLog', schema);
