const { Schema, model } = require('mongoose');
const { STATUS_LIST, S, PROJECT_TYPES, STAGES } = require('../utils/constants');

const historySchema = new Schema(
  {
    from: String,
    to: { type: String, required: true },
    action: String,
    by: { type: Schema.Types.ObjectId, ref: 'User' },
    byRole: String,
    at: { type: Date, default: Date.now },
    comment: { type: String, maxlength: 2000 },
  },
  { _id: false }
);

const score = { type: Number, min: 0, max: 20 };

const schema = new Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 5, maxlength: 200 },
    abstract: { type: String, required: [true, 'Abstract is required'], trim: true, minlength: 30, maxlength: 3000 },
    domain: { type: String, required: [true, 'Domain is required'], trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 10000, default: '' },
    type: { type: String, enum: PROJECT_TYPES, default: 'PROJECT' },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    studentUser: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    academicYear: { type: Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    guide: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: STATUS_LIST, default: S.DRAFT },
    stage: { type: String, enum: STAGES, default: 'PROPOSAL' },
    currentVersion: { type: Number, default: 0 },
    progressPercent: { type: Number, min: 0, max: 100, default: 0 },
    deadline: Date,
    completedAt: Date,
    evaluationScore: { type: Number, min: 0, max: 100 },
    evaluationBreakdown: { originality: score, methodology: score, implementation: score, documentation: score, presentation: score },
    similarity: {
      percent: { type: Number, min: 0, max: 100 },
      reportDocument: { type: Schema.Types.ObjectId, ref: 'Document' },
      checkedAt: Date,
      checkedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    },
    statusHistory: [historySchema],
  },
  { timestamps: true }
);

schema.index({ studentUser: 1, status: 1 });
schema.index({ guide: 1, status: 1 });
schema.index({ department: 1, academicYear: 1, status: 1 });
schema.index({ title: 'text', abstract: 'text', domain: 'text' });
schema.index({ deadline: 1 });

module.exports = model('Project', schema);
