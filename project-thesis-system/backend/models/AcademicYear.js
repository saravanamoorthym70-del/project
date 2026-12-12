const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    label: { type: String, required: true, trim: true, unique: true, match: [/^\d{4}-\d{2}$/, 'Use the format 2026-27'] },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: false },
    submissionDeadline: { type: Date },
  },
  { timestamps: true }
);
schema.pre('validate', function (next) {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) return next(new Error('endDate must be after startDate'));
  next();
});
module.exports = model('AcademicYear', schema);
