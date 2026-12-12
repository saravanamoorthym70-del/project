const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true, maxlength: 40 },
    title: { type: String, required: true, maxlength: 200 },
    message: { type: String, maxlength: 1000, default: '' },
    link: { type: String, maxlength: 200 },
    isRead: { type: Boolean, default: false },
    emailSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);
schema.index({ user: 1, isRead: 1, createdAt: -1 });
module.exports = model('Notification', schema);
