const { Schema, model } = require('mongoose');
const { DOC_KINDS } = require('../utils/constants');

const schema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    submission: { type: Schema.Types.ObjectId, ref: 'Submission', default: null },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    originalName: { type: String, required: true, maxlength: 200 },
    storedName: { type: String, required: true, unique: true },
    extension: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 1 },
    checksum: { type: String, required: true },
    kind: { type: String, enum: DOC_KINDS, required: true },
    version: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);
schema.index({ project: 1, kind: 1, version: 1 });
module.exports = model('Document', schema);
