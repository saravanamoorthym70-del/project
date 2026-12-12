const Department = require('../models/Department');
const AcademicYear = require('../models/AcademicYear');
const User = require('../models/User');
const Student = require('../models/Student');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const audit = require('../services/auditService');
const appConfig = require('../config/env');
const { getConfig, updateConfig } = require('../services/configService');

// ---- Departments
exports.listDepartments = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await Department.find().populate('hod', 'name email').sort('name') });
});
exports.createDepartment = asyncHandler(async (req, res) => {
  const d = await Department.create({ name: req.body.name, code: req.body.code, hod: req.body.hod });
  await audit(req, 'DEPARTMENT_CREATED', 'Department', d._id, { code: d.code });
  res.status(201).json({ success: true, data: d });
});
exports.updateDepartment = asyncHandler(async (req, res) => {
  const d = await Department.findByIdAndUpdate(req.params.id, { name: req.body.name, code: req.body.code, hod: req.body.hod || null }, { new: true, runValidators: true });
  if (!d) throw new ApiError(404, 'Department not found');
  await audit(req, 'DEPARTMENT_UPDATED', 'Department', d._id);
  res.json({ success: true, data: d });
});
exports.deleteDepartment = asyncHandler(async (req, res) => {
  const used = (await User.exists({ department: req.params.id })) || (await Student.exists({ department: req.params.id })) || (await Project.exists({ department: req.params.id }));
  if (used) throw new ApiError(409, 'Department is in use and cannot be deleted');
  const d = await Department.findByIdAndDelete(req.params.id);
  if (!d) throw new ApiError(404, 'Department not found');
  await audit(req, 'DEPARTMENT_DELETED', 'Department', d._id, { code: d.code });
  res.json({ success: true, message: 'Department deleted' });
});

// ---- Academic years
exports.listYears = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await AcademicYear.find().sort('-startDate') });
});
exports.createYear = asyncHandler(async (req, res) => {
  if (req.body.isActive) await AcademicYear.updateMany({}, { isActive: false }); // only one active year
  const y = await AcademicYear.create(req.body);
  await audit(req, 'YEAR_CREATED', 'AcademicYear', y._id, { label: y.label });
  res.status(201).json({ success: true, data: y });
});
exports.updateYear = asyncHandler(async (req, res) => {
  if (req.body.isActive) await AcademicYear.updateMany({ _id: { $ne: req.params.id } }, { isActive: false });
  const y = await AcademicYear.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!y) throw new ApiError(404, 'Academic year not found');
  await audit(req, 'YEAR_UPDATED', 'AcademicYear', y._id);
  res.json({ success: true, data: y });
});
exports.deleteYear = asyncHandler(async (req, res) => {
  if ((await Project.exists({ academicYear: req.params.id })) || (await Student.exists({ academicYear: req.params.id }))) throw new ApiError(409, 'Academic year is in use and cannot be deleted');
  const y = await AcademicYear.findByIdAndDelete(req.params.id);
  if (!y) throw new ApiError(404, 'Academic year not found');
  await audit(req, 'YEAR_DELETED', 'AcademicYear', y._id);
  res.json({ success: true, message: 'Academic year deleted' });
});

// ---- System config
exports.getConfig = asyncHandler(async (_req, res) => {
  const { key, _id, __v, ...rest } = await getConfig();
  rest.maxFileSizeMB = Math.min(rest.maxFileSizeMB, appConfig.maxUploadMb); // host-level cap (e.g. 4 MB on Vercel)
  res.json({ success: true, data: rest });
});
exports.updateConfig = asyncHandler(async (req, res) => {
  const allowed = ['maxFileSizeMB', 'allowedExtensions', 'emailNotifications', 'deadlineReminderDays'];
  const patch = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  const { key, _id, __v, ...rest } = await updateConfig(patch);
  await audit(req, 'CONFIG_UPDATED', 'SystemConfig', _id, patch);
  res.json({ success: true, data: rest });
});
