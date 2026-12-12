const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    name: { type: String, required: [true, 'Department name is required'], trim: true, unique: true, maxlength: 120 },
    code: { type: String, required: [true, 'Department code is required'], trim: true, uppercase: true, unique: true, maxlength: 12 },
    hod: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);
module.exports = model('Department', schema);
