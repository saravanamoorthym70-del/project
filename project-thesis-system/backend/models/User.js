const { Schema, model } = require('mongoose');
const bcrypt = require('bcrypt');
const { ROLE_LIST, ROLES } = require('../utils/constants');
const config = require('../config/env');

const schema = new Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'],
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLE_LIST, default: ROLES.STUDENT, required: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department' },
    isActive: { type: Boolean, default: true },
    lastLogin: Date,
    refreshTokenHash: { type: String, select: false },
  },
  { timestamps: true }
);
schema.index({ role: 1, department: 1 });

schema.statics.hashPassword = (plain) => bcrypt.hash(plain, config.bcryptRounds);
schema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};
schema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.refreshTokenHash;
    delete ret.__v;
    return ret;
  },
});
module.exports = model('User', schema);
