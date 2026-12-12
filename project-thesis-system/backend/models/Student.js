const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    rollNumber: { type: String, required: [true, 'Roll number is required'], trim: true, uppercase: true, unique: true, maxlength: 30 },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    academicYear: { type: Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    semester: { type: Number, min: 1, max: 12, default: 1 },
    phone: { type: String, trim: true, match: [/^[0-9+\-\s]{7,15}$/, 'Invalid phone number'] },
  },
  { timestamps: true }
);
module.exports = model('Student', schema);
