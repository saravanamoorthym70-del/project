const Project = require('../models/Project');
const Student = require('../models/Student');
const AcademicYear = require('../models/AcademicYear');
const Submission = require('../models/Submission');
const Document = require('../models/Document');
const Review = require('../models/Review');
const GuideAssignment = require('../models/GuideAssignment');
const User = require('../models/User');
const Department = require('../models/Department');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const audit = require('../services/auditService');
const storage = require('../services/storageService');
const workflow = require('../services/workflowService');
const { notify } = require('../services/notificationService');
const { streamReceipt } = require('../services/pdfService');
const { scopeFilter, canAccess } = require('../utils/projectAccess');
const { ROLES: R, S, STATUS_LIST, TERMINAL, progressFor } = require('../utils/constants');
const { isStr, isId, escapeRegex, parsePage, parseSort, pageMeta } = require('../utils/helpers');

const POP = [
  { path: 'studentUser', select: 'name email' },
  { path: 'student', select: 'rollNumber semester phone' },
  { path: 'guide', select: 'name email' },
  { path: 'department', select: 'name code' },
  { path: 'academicYear', select: 'label' },
];

async function loadAccessible(req, { populate = false } = {}) {
  let q = Project.findById(req.params.id);
  if (populate) q = q.populate(POP);
  const project = await q;
  if (!project) throw new ApiError(404, 'Project not found');
  if (!canAccess(project, req.user)) throw new ApiError(403, 'You do not have access to this project');
  return project;
}
const detail = async (project, user) => {
  const [documents, submissions, reviews, assignments] = await Promise.all([
    Document.find({ project: project._id }).populate('uploadedBy', 'name role').sort('-createdAt').lean(),
    Submission.find({ project: project._id }).sort('-createdAt').lean(),
    Review.find({ project: project._id }).populate('reviewer', 'name role').sort('-createdAt').lean(),
    GuideAssignment.find({ project: project._id }).populate('guide assignedBy', 'name').sort('-assignedAt').lean(),
  ]);
  return { project, documents, submissions, reviews, assignments, permissions: workflow.describe(project, user) };
};

exports.create = asyncHandler(async (req, res) => {
  const profile = await Student.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(400, 'Student profile not found');
  if (await Project.exists({ studentUser: req.user._id, status: { $nin: TERMINAL } })) {
    throw new ApiError(409, 'You already have an active project. Finish or close it before starting another.');
  }
  const year = await AcademicYear.findById(profile.academicYear);
  const { title, abstract, domain, description, type } = req.body;
  const project = await Project.create({
    title, abstract, domain, description, type,
    student: profile._id, studentUser: req.user._id, department: profile.department, academicYear: profile.academicYear,
    deadline: year?.submissionDeadline, progressPercent: progressFor(S.DRAFT, 'PROPOSAL'),
    statusHistory: [{ from: null, to: S.DRAFT, action: 'CREATE', by: req.user._id, byRole: R.STUDENT }],
  });
  await audit(req, 'PROJECT_CREATED', 'Project', project._id, { title });
  res.status(201).json({ success: true, data: project });
});

exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query);
  const q = req.query;
  const role = req.user.role;
  const filter = { ...scopeFilter(req.user) };
  if (isStr(q.status) && STATUS_LIST.includes(q.status)) filter.status = q.status;
  if (isStr(q.domain)) filter.domain = new RegExp(`^${escapeRegex(q.domain)}$`, 'i');
  if (isStr(q.academicYear) && isId(q.academicYear)) filter.academicYear = q.academicYear;
  if (role === R.ADMIN && isStr(q.department) && isId(q.department)) filter.department = q.department;
  if ([R.HOD, R.ADMIN].includes(role)) {
    if (isStr(q.guide) && isId(q.guide)) filter.guide = q.guide;
    if (q.unassigned === 'true') { filter.guide = null; filter.status = { $nin: [S.DRAFT, ...TERMINAL] }; }
  }
  if (q.overdue === 'true') { filter.deadline = { $lt: new Date() }; filter.status = { $nin: [...TERMINAL] }; }
  if (isStr(q.search) && q.search.trim()) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    filter.$or = [{ title: rx }, { domain: rx }, { abstract: rx }];
  }
  const sort = parseSort(q, ['createdAt', 'updatedAt', 'title', 'status', 'deadline', 'progressPercent'], '-updatedAt');
  const [items, total] = await Promise.all([
    Project.find(filter).populate(POP).sort(sort).skip(skip).limit(limit).lean(),
    Project.countDocuments(filter),
  ]);
  res.json({ success: true, data: items, meta: pageMeta(page, limit, total) });
});

exports.getOne = asyncHandler(async (req, res) => {
  const project = await loadAccessible(req, { populate: true });
  res.json({ success: true, data: await detail(project, req.user) });
});

exports.update = asyncHandler(async (req, res) => {
  const project = await loadAccessible(req);
  if (!workflow.describe(project, req.user).canEdit) throw new ApiError(409, 'This project cannot be edited in its current status');
  ['title', 'abstract', 'domain', 'description', 'type'].forEach((k) => { if (req.body[k] !== undefined) project[k] = req.body[k]; });
  await project.save();
  await audit(req, 'PROJECT_UPDATED', 'Project', project._id, { fields: Object.keys(req.body) });
  res.json({ success: true, data: project });
});

exports.transition = asyncHandler(async (req, res) => {
  const project = await loadAccessible(req);
  await workflow.perform({ project, action: req.body.action, actor: req.user, comment: req.body.comment, scores: req.body.scores, req });
  const fresh = await Project.findById(project._id).populate(POP);
  res.json({ success: true, data: await detail(fresh, req.user) });
});

exports.assignGuide = asyncHandler(async (req, res) => {
  const project = await loadAccessible(req);
  if (!workflow.describe(project, req.user).canAssign) throw new ApiError(409, 'A guide cannot be assigned to this project now');
  const guide = await User.findOne({ _id: req.body.guideId, role: R.GUIDE, isActive: true });
  if (!guide) throw new ApiError(404, 'Guide not found');
  if (String(guide.department) !== String(project.department)) throw new ApiError(400, 'Guide belongs to a different department');

  await GuideAssignment.updateMany({ project: project._id, active: true }, { active: false, unassignedAt: new Date() });
  await GuideAssignment.create({ project: project._id, guide: guide._id, assignedBy: req.user._id });
  const previous = project.guide;
  project.guide = guide._id;
  await project.save();
  await audit(req, 'GUIDE_ASSIGNED', 'Project', project._id, { guide: guide.email, previous });
  await notify([guide._id, project.studentUser], {
    type: 'ASSIGNMENT', title: `${project.title}: guide assigned`, message: `${guide.name} is now the project guide.`, link: `/projects/${project._id}`,
  });
  const fresh = await Project.findById(project._id).populate(POP);
  res.json({ success: true, data: await detail(fresh, req.user) });
});

exports.uploadDocuments = asyncHandler(async (req, res) => {
  const project = await loadAccessible(req);
  if (!workflow.describe(project, req.user).canUpload) throw new ApiError(409, 'Documents cannot be uploaded in the current status');
  const files = req.files || [];
  if (!files.length) throw new ApiError(400, 'No files uploaded');
  const { kind } = req.body;
  if (kind === 'THESIS' && project.stage !== 'THESIS') throw new ApiError(409, 'The thesis can be uploaded only after the proposal is approved');
  if (kind === 'PROPOSAL' && project.stage !== 'PROPOSAL') throw new ApiError(409, 'The proposal stage is already complete');

  let sub = await Submission.findOne({ project: project._id, status: 'OPEN' });
  if (!sub) {
    const last = await Submission.findOne({ project: project._id, stage: project.stage }).sort('-version');
    sub = await Submission.create({ project: project._id, stage: project.stage, version: (last?.version || 0) + 1 });
  }
  const created = [];
  const stored = [];
  try {
    for (const f of files) {
      const lastDoc = await Document.findOne({ project: project._id, kind }).sort('-version');
      const storedName = await storage.save(f.buffer, f.extension);
      stored.push(storedName);
      const d = await Document.create({
        project: project._id, submission: sub._id, uploadedBy: req.user._id, originalName: f.safeName, storedName,
        extension: f.extension, mimeType: f.detectedMime, size: f.size, checksum: f.checksum, kind, version: (lastDoc?.version || 0) + 1,
      });
      created.push(d);
      sub.documents.push(d._id);
    }
    await sub.save();
  } catch (e) {
    await Promise.all(stored.map(storage.remove));
    await Document.deleteMany({ _id: { $in: created.map((d) => d._id) } });
    throw e;
  }
  await audit(req, 'DOCUMENTS_UPLOADED', 'Project', project._id, { kind, files: created.map((d) => d.originalName) });
  res.status(201).json({ success: true, data: created });
});

exports.setSimilarity = asyncHandler(async (req, res) => {
  const project = await loadAccessible(req);
  if (!workflow.describe(project, req.user).canManageMeta) throw new ApiError(403, 'You cannot update the similarity report for this project');
  let reportDoc = project.similarity?.reportDocument;
  const f = req.file;
  if (f) {
    const storedName = await storage.save(f.buffer, f.extension);
    const last = await Document.findOne({ project: project._id, kind: 'SIMILARITY_REPORT' }).sort('-version');
    const d = await Document.create({
      project: project._id, uploadedBy: req.user._id, originalName: f.safeName, storedName, extension: f.extension,
      mimeType: f.detectedMime, size: f.size, checksum: f.checksum, kind: 'SIMILARITY_REPORT', version: (last?.version || 0) + 1,
    });
    reportDoc = d._id;
  }
  project.similarity = { percent: Number(req.body.percent), reportDocument: reportDoc, checkedAt: new Date(), checkedBy: req.user._id };
  await project.save();
  await audit(req, 'SIMILARITY_RECORDED', 'Project', project._id, { percent: project.similarity.percent });
  res.json({ success: true, data: project });
});

exports.setProgress = asyncHandler(async (req, res) => {
  const project = await loadAccessible(req);
  if (!workflow.describe(project, req.user).canManageMeta) throw new ApiError(403, 'You cannot update progress for this project');
  project.progressPercent = Number(req.body.progressPercent);
  await project.save();
  await audit(req, 'PROGRESS_UPDATED', 'Project', project._id, { progressPercent: project.progressPercent });
  res.json({ success: true, data: project });
});

exports.setDeadline = asyncHandler(async (req, res) => {
  const project = await loadAccessible(req);
  if (![R.HOD, R.ADMIN].includes(req.user.role)) throw new ApiError(403, 'Only the HOD or an administrator can set deadlines');
  project.deadline = req.body.deadline || undefined;
  await project.save();
  await audit(req, 'DEADLINE_SET', 'Project', project._id, { deadline: project.deadline });
  await notify([project.studentUser], {
    type: 'DEADLINE', title: `${project.title}: deadline ${project.deadline ? 'set' : 'removed'}`,
    message: project.deadline ? `Submission deadline: ${project.deadline.toDateString()}` : '', link: `/projects/${project._id}`,
  });
  res.json({ success: true, data: project });
});

exports.receipt = asyncHandler(async (req, res) => {
  const project = await loadAccessible(req, { populate: true });
  if (project.status !== S.COMPLETED) throw new ApiError(409, 'A receipt is available only for completed projects');
  const documents = await Document.find({ project: project._id, kind: { $ne: 'SIMILARITY_REPORT' } }).sort('kind version').lean();
  await audit(req, 'RECEIPT_DOWNLOADED', 'Project', project._id);
  streamReceipt(res, {
    project, documents, guide: project.guide, student: project.student, studentUser: project.studentUser,
    department: project.department, year: project.academicYear,
  });
});
