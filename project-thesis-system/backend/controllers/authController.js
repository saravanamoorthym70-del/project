const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Student = require('../models/Student');
const Department = require('../models/Department');
const AcademicYear = require('../models/AcademicYear');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const audit = require('../services/auditService');
const config = require('../config/env');
const { ROLES } = require('../utils/constants');
const bcrypt = require('bcrypt');

// Valid bcrypt hash used to equalise timing when the email does not exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', config.bcryptRounds);

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const signAccess = (u) => jwt.sign({ sub: String(u._id), role: u.role }, config.accessSecret, { expiresIn: config.accessTtl, algorithm: 'HS256' });
const signRefresh = (u) => jwt.sign({ sub: String(u._id), jti: crypto.randomUUID() }, config.refreshSecret, { expiresIn: `${config.refreshDays}d`, algorithm: 'HS256' });

const cookieOpts = () => ({
  httpOnly: true, secure: config.isProd || config.cookieSameSite === 'none', sameSite: config.cookieSameSite,
  maxAge: config.refreshDays * 24 * 3600 * 1000, path: '/api/auth',
});

async function issueTokens(user, res) {
  const refresh = signRefresh(user);
  await User.updateOne({ _id: user._id }, { refreshTokenHash: sha(refresh), lastLogin: new Date() });
  res.cookie('refreshToken', refresh, cookieOpts());
  return signAccess(user);
}
async function profileOf(user) {
  const u = await User.findById(user._id).populate('department', 'name code');
  const student = user.role === ROLES.STUDENT ? await Student.findOne({ user: user._id }).populate('academicYear', 'label') : null;
  return { user: u, student };
}

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, rollNumber, department, semester, phone } = req.body;
  if (!(await Department.exists({ _id: department }))) throw new ApiError(400, 'Department not found');
  const year = req.body.academicYear ? await AcademicYear.findById(req.body.academicYear) : await AcademicYear.findOne({ isActive: true });
  if (!year) throw new ApiError(400, 'No active academic year is configured. Contact the administrator.');
  if (await Student.exists({ rollNumber: String(rollNumber).trim().toUpperCase() })) throw new ApiError(409, 'This roll number is already registered');

  const user = await User.create({ name, email, passwordHash: await User.hashPassword(password), role: ROLES.STUDENT, department });
  try {
    await Student.create({ user: user._id, rollNumber, department, academicYear: year._id, semester, phone });
  } catch (e) {
    await User.deleteOne({ _id: user._id }); // keep User/Student in sync
    throw e;
  }
  await audit(req, 'USER_REGISTERED', 'User', user._id, { role: user.role }, user);
  const accessToken = await issueTokens(user, res);
  res.status(201).json({ success: true, data: { accessToken, ...(await profileOf(user)) } });
});

exports.login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
  // Compare even when the user is missing so response time does not reveal valid emails.
  const ok = user ? await user.comparePassword(req.body.password) : await bcrypt.compare(req.body.password, DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');
  const accessToken = await issueTokens(user, res);
  await audit(req, 'LOGIN', 'User', user._id, {}, user);
  res.json({ success: true, data: { accessToken, ...(await profileOf(user)) } });
});

exports.refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw new ApiError(401, 'No session');
  let payload;
  try { payload = jwt.verify(token, config.refreshSecret, { algorithms: ['HS256'] }); } catch { throw new ApiError(401, 'Session expired'); }
  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || !user.isActive) throw new ApiError(401, 'Session invalid');
  if (user.refreshTokenHash !== sha(token)) {
    // Token reuse: revoke the session entirely.
    await User.updateOne({ _id: user._id }, { $unset: { refreshTokenHash: 1 } });
    res.clearCookie('refreshToken', { path: '/api/auth' });
    throw new ApiError(401, 'Session revoked, please sign in again');
  }
  const accessToken = await issueTokens(user, res); // rotation
  res.json({ success: true, data: { accessToken } });
});

exports.logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    try {
      const { sub } = jwt.verify(token, config.refreshSecret);
      await User.updateOne({ _id: sub }, { $unset: { refreshTokenHash: 1 } });
    } catch { /* ignore */ }
  }
  res.clearCookie('refreshToken', { path: '/api/auth' });
  res.json({ success: true, message: 'Logged out' });
});

exports.me = asyncHandler(async (req, res) => res.json({ success: true, data: await profileOf(req.user) }));

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await user.comparePassword(req.body.currentPassword))) throw new ApiError(400, 'Current password is incorrect');
  user.passwordHash = await User.hashPassword(req.body.newPassword);
  user.refreshTokenHash = undefined;
  await user.save();
  await audit(req, 'PASSWORD_CHANGED', 'User', user._id);
  res.clearCookie('refreshToken', { path: '/api/auth' });
  res.json({ success: true, message: 'Password updated. Please sign in again.' });
});
