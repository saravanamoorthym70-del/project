const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    maxFileSizeMB: { type: Number, default: 25, min: 1, max: 200 },
    allowedExtensions: { type: [String], default: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'zip'] },
    emailNotifications: { type: Boolean, default: false },
    deadlineReminderDays: { type: Number, default: 3, min: 1, max: 30 },
  },
  { timestamps: true }
);
module.exports = model('SystemConfig', schema);
