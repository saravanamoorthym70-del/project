const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    stage: { type: String, enum: ['PROPOSAL', 'THESIS'], required: true },
    version: { type: Number, required: true, min: 1 },
    documents: [{ type: Schema.Types.ObjectId, ref: 'Document' }],
    note: { type: String, maxlength: 2000 },
    status: { type: String, enum: ['OPEN', 'SUBMITTED'], default: 'OPEN' },
    submittedAt: Date,
  },
  { timestamps: true }
);
schema.index({ project: 1, stage: 1, version: 1 }, { unique: true });
schema.index({ project: 1, status: 1 });
module.exports = model('Submission', schema);
