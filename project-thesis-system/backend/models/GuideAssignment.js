const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    guide: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedAt: { type: Date, default: Date.now },
    active: { type: Boolean, default: true },
    unassignedAt: Date,
  },
  { timestamps: true }
);
// A project can have only one active guide.
schema.index({ project: 1 }, { unique: true, partialFilterExpression: { active: true } });
schema.index({ guide: 1, active: 1 });
module.exports = model('GuideAssignment', schema);
