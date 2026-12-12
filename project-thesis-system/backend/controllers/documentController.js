const Document = require('../models/Document');
const Project = require('../models/Project');
const Submission = require('../models/Submission');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const audit = require('../services/auditService');
const storage = require('../services/storageService');
const workflow = require('../services/workflowService');
const { canAccess } = require('../utils/projectAccess');
const { DOWNLOAD_MIME } = require('../utils/constants');

async function loadDoc(req) {
  const doc = await Document.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Document not found');
  const project = await Project.findById(doc.project);
  if (!project || !canAccess(project, req.user)) throw new ApiError(403, 'You do not have access to this document');
  return { doc, project };
}

/** GET /documents/:id/download[?inline=1]  Inline is honoured for PDFs only. */
exports.download = asyncHandler(async (req, res) => {
  const { doc } = await loadDoc(req);
  const inline = req.query.inline === '1' && doc.extension === 'pdf';
  res.setHeader('Content-Type', DOWNLOAD_MIME[doc.extension] || 'application/octet-stream');
  res.setHeader('Content-Length', doc.size);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(doc.originalName)}"`);
  await audit(req, 'DOCUMENT_DOWNLOADED', 'Document', doc._id, { inline });
  const stream = storage.stream(doc.storedName);
  stream.on('error', () => { if (!res.headersSent) res.status(404).json({ success: false, message: 'File missing from storage' }); else res.end(); });
  stream.pipe(res);
});

/** Students may delete files only from their own open (unsubmitted) submission. */
exports.remove = asyncHandler(async (req, res) => {
  const { doc, project } = await loadDoc(req);
  if (!workflow.describe(project, req.user).canUpload) throw new ApiError(403, 'Documents cannot be removed in the current status');
  const sub = await Submission.findOne({ _id: doc.submission, status: 'OPEN' });
  if (!sub) throw new ApiError(409, 'Submitted documents are part of the permanent record and cannot be deleted');
  sub.documents.pull(doc._id);
  await sub.save();
  await storage.remove(doc.storedName);
  await doc.deleteOne();
  await audit(req, 'DOCUMENT_DELETED', 'Document', doc._id, { name: doc.originalName });
  res.json({ success: true, message: 'Document removed' });
});
