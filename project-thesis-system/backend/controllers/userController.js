const User = require('../models/User');
const Student = require('../models/Student');
const Department = require('../models/Department');
const AcademicYear = require('../models/AcademicYear');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const audit = require('../services/auditService');
const { ROLES: R, ROLE_LIST } = require('../utils/constants');
const { isStr, isId, escapeRegex, parsePage, parseSort, pageMeta } = require('../utils/helpers');

const HOD_MANAGED = [R.STUDENT, R.GUIDE];

exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query);
  const q = req.query;
  const filter = {};
  if (req.user.role === R.HOD) {
    filter.department = req.user.department;
    filter.role = { $in: HOD_MANAGED };
  }
  if (isStr(q.role) && ROLE_LIST.includes(q.role) && (req.user.role === R.ADMIN || HOD_MANAGED.includes(q.role))) filter.role = q.role;
  if (isStr(q.department) && isId(q.department) && req.user.role === R.ADMIN) filter.department = q.department;
  if (q.isActive === 'true' || q.isActive === 'false') filter.isActive = q.isActive === 'true';
  if (isStr(q.search)) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const sort = parseSort(q, ['createdAt', 'name', 'email', 'role', 'lastLogin'], '-createdAt');
  const [users, total] = await Promise.all([
    User.find(filter).populate('department', 'name code').sort(sort).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const profiles = await Student.find({ user: { $in: users.map((u) => u._id) } }).select('user rollNumber semester').lean();
  const byUser = Object.fromEntries(profiles.map((p) => [String(p.user), p]));
  const data = users.map(({ passwordHash, refreshTokenHash, __v, ...u }) => ({ ...u, student: byUser[String(u._id)] || null }));
  res.json({ success: true, data, meta: pageMeta(page, limit, total) });
});

exports.create = asyncHandler(async (req, res) => {
  const { name, email, password, role, rollNumber, semester } = req.body;
  let { department } = req.body;
  if (req.user.role === R.HOD) {
    if (!HOD_MANAGED.includes(role)) throw new ApiError(403, 'HODs can create only students and guides');
    department = req.user.department;
  }
  if (role !== R.ADMIN && !department) throw new ApiError(422, 'Department is required for this role');
  if (department && !(await Department.exists({ _id: department }))) throw new ApiError(400, 'Department not found');

  let year;
  if (role === R.STUDENT) {
    if (!rollNumber) throw new ApiError(422, 'Roll number is required for students');
    year = req.body.academicYear ? await AcademicYear.findById(req.body.academicYear) : await AcademicYear.findOne({ isActive: true });
    if (!year) throw new ApiError(400, 'No active academic year is configured');
  }
  const user = await User.create({ name, email, passwordHash: await User.hashPassword(password), role, department: department || undefined });
  try {
    if (role === R.STUDENT) await Student.create({ user: user._id, rollNumber, department, academicYear: year._id, semester });
    if (role === R.HOD) await Department.updateOne({ _id: department }, { hod: user._id });
  } catch (e) {
    await User.deleteOne({ _id: user._id });
    throw e;
  }
  await audit(req, 'USER_CREATED', 'User', user._id, { role, email });
  res.status(201).json({ success: true, data: user });
});

exports.update = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  const isAdmin = req.user.role === R.ADMIN;
  if (!isAdmin) {
    if (String(user.department) !== String(req.user.department) || !HOD_MANAGED.includes(user.role)) throw new ApiError(403, 'You can manage only students and guides of your department');
    if (req.body.role !== undefined || req.body.department !== undefined) throw new ApiError(403, 'Only an administrator can change role or department');
  }
  if (String(user._id) === String(req.user._id) && (req.body.isActive === false || (req.body.role && req.body.role !== user.role))) {
    throw new ApiError(400, 'You cannot deactivate or change the role of your own account');
  }
  const { name, role, department, isActive, password } = req.body;
  if (name !== undefined) user.name = name;
  if (isAdmin && role !== undefined) user.role = role;
  if (isAdmin && department !== undefined) user.department = department || undefined;
  if (isActive !== undefined) {
    user.isActive = isActive;
    if (!isActive) user.refreshTokenHash = undefined; // end their session
  }
  if (password) { user.passwordHash = await User.hashPassword(password); user.refreshTokenHash = undefined; }
  await user.save();
  if (isAdmin && user.role === R.HOD && user.department) await Department.updateOne({ _id: user.department }, { hod: user._id });
  await audit(req, 'USER_UPDATED', 'User', user._id, { fields: Object.keys(req.body).filter((k) => k !== 'password'), passwordReset: !!password });
  res.json({ success: true, data: user });
});
