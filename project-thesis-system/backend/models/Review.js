const { Schema, model } = require('mongoose');
const { RUBRIC } = require('../utils/constants');

const rubric = {};
RUBRIC.forEach((k) => (rubric[k] = { type: Number, min: 0, max: 20 }));

const schema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    submission: { type: Schema.Types.ObjectId, ref: 'Submission' },
    reviewer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reviewerRole: { type: String, enum: ['GUIDE', 'HOD', 'ADMIN'], required: true },
    decision: { type: String, enum: ['APPROVED', 'REJECTED', 'CHANGES_REQUESTED'], required: true },
    comments: { type: String, trim: true, maxlength: 4000, default: '' },
    rubricScores: rubric,
    totalScore: { type: Number, min: 0, max: 100 },
  },
  { timestamps: true }
);
schema.index({ project: 1, createdAt: -1 });
schema.index({ submission: 1, reviewer: 1 });
module.exports = model('Review', schema);
