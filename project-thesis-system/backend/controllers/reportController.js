const Project = require('../models/Project');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { scopeFilter } = require('../utils/projectAccess');
const { ROLES: R, S, TERMINAL } = require('../utils/constants');
const { isStr, isId, csvCell } = require('../utils/helpers');

const ACTION_STATUSES = {
  STUDENT: [S.DRAFT, S.MODIFICATIONS_REQUESTED, S.PROPOSAL_APPROVED],
  GUIDE: [S.PROPOSAL_SUBMITTED, S.THESIS_SUBMITTED, S.UNDER_REVIEW],
  HOD: [S.HOD_REVIEW],
  ADMIN: [],
};
const toPairs = (arr, key = '_id') => arr.map((x) => ({ [key === '_id' ? 'name' : key]: x._id, count: x.count }));

/** Dashboard numbers, scoped to what the caller may see. */
exports.summary = asyncHandler(async (req, res) => {
  const match = scopeFilter(req.user);
  const now = new Date();
  const open = { $nin: TERMINAL };
  const [byStatus, byMonth, byDomain, byDept, overdue, unassigned, actionRequired, recent, stats, users] = await Promise.all([
    Project.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Project.aggregate([{ $match: match }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }, { $limit: 12 }]),
    Project.aggregate([{ $match: match }, { $group: { _id: '$domain', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
    [R.HOD, R.ADMIN].includes(req.user.role)
      ? Project.aggregate([{ $match: match }, { $group: { _id: '$department', count: { $sum: 1 } } }, { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'd' } }, { $project: { count: 1, name: { $ifNull: [{ $arrayElemAt: ['$d.code', 0] }, 'N/A'] } } }])
      : [],
    Project.countDocuments({ ...match, deadline: { $lt: now }, status: open }),
    [R.HOD, R.ADMIN].includes(req.user.role) ? Project.countDocuments({ ...match, guide: null, status: { $nin: [S.DRAFT, ...TERMINAL] } }) : 0,
    ACTION_STATUSES[req.user.role]?.length ? Project.countDocuments({ ...match, status: { $in: ACTION_STATUSES[req.user.role] } }) : 0,
    Project.find(match).sort('-updatedAt').limit(5).populate('studentUser', 'name').populate('guide', 'name').select('title status progressPercent deadline studentUser guide updatedAt').lean(),
    Project.aggregate([{ $match: match }, { $group: { _id: null, avgScore: { $avg: '$evaluationScore' }, avgSimilarity: { $avg: '$similarity.percent' } } }]),
    req.user.role === R.ADMIN ? User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]) : [],
  ]);
  const count = (st) => byStatus.find((s) => s._id === st)?.count || 0;
  res.json({
    success: true,
    data: {
      total: byStatus.reduce((a, b) => a + b.count, 0),
      completed: count(S.COMPLETED), rejected: count(S.REJECTED), overdue, unassigned, actionRequired,
      avgScore: stats[0]?.avgScore ? Math.round(stats[0].avgScore * 10) / 10 : null,
      avgSimilarity: stats[0]?.avgSimilarity ? Math.round(stats[0].avgSimilarity * 10) / 10 : null,
      byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })),
      byMonth: byMonth.map((m) => ({ month: m._id, count: m.count })),
      byDomain: toPairs(byDomain), byDepartment: byDept.map((d) => ({ name: d.name, count: d.count })),
      recent, users: Object.fromEntries(users.map((u) => [u._id, u.count])),
    },
  });
});

async function buildReport(req, { department, academicYear }) {
  const match = {};
  if (req.user.role === R.HOD) match.department = req.user.department;
  else if (isStr(department) && isId(department)) match.department = department;
  if (isStr(academicYear) && isId(academicYear)) match.academicYear = academicYear;
  const projects = await Project.find(match)
    .populate('studentUser', 'name').populate('student', 'rollNumber').populate('guide', 'name')
    .populate('department', 'name code').populate('academicYear', 'label').sort('department title').lean();

  const now = Date.now();
  const tally = (keyFn) => {
    const m = {};
    projects.forEach((p) => { const k = keyFn(p) || 'Unassigned'; (m[k] ||= { name: k, total: 0, completed: 0 }); m[k].total++; if (p.status === S.COMPLETED) m[k].completed++; });
    return Object.values(m).sort((a, b) => b.total - a.total);
  };
  const scored = projects.filter((p) => typeof p.evaluationScore === 'number');
  const sim = projects.filter((p) => typeof p.similarity?.percent === 'number');
  return {
    totals: {
      total: projects.length,
      completed: projects.filter((p) => p.status === S.COMPLETED).length,
      rejected: projects.filter((p) => p.status === S.REJECTED).length,
      inProgress: projects.filter((p) => !TERMINAL.includes(p.status)).length,
      overdue: projects.filter((p) => p.deadline && new Date(p.deadline) < now && !TERMINAL.includes(p.status)).length,
      avgScore: scored.length ? +(scored.reduce((a, p) => a + p.evaluationScore, 0) / scored.length).toFixed(1) : null,
      avgSimilarity: sim.length ? +(sim.reduce((a, p) => a + p.similarity.percent, 0) / sim.length).toFixed(1) : null,
    },
    byStatus: tally((p) => p.status).map((x) => ({ status: x.name, count: x.total })),
    byGuide: tally((p) => p.guide?.name),
    byDomain: tally((p) => p.domain),
    byDepartment: tally((p) => p.department?.code),
    rows: projects.map((p) => ({
      title: p.title, student: p.studentUser?.name, rollNumber: p.student?.rollNumber, department: p.department?.code,
      academicYear: p.academicYear?.label, guide: p.guide?.name || '', domain: p.domain, status: p.status,
      progress: p.progressPercent, score: p.evaluationScore ?? '', similarity: p.similarity?.percent ?? '',
      deadline: p.deadline ? new Date(p.deadline).toISOString().slice(0, 10) : '',
    })),
  };
}

/** GET /reports/department?department=&academicYear=&format=csv */
exports.department = asyncHandler(async (req, res) => {
  const report = await buildReport(req, req.query);
  if (req.query.format === 'csv') {
    const cols = ['title', 'student', 'rollNumber', 'department', 'academicYear', 'guide', 'domain', 'status', 'progress', 'score', 'similarity', 'deadline'];
    const csv = [cols.join(','), ...report.rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="department-report.csv"');
    return res.send(`\uFEFF${csv}`);
  }
  const { rows, ...summary } = report;
  res.json({ success: true, data: { ...summary, rowCount: rows.length } });
});

/** GET /reports/academic-year/:id  (admin sees all departments, HOD only their own) */
exports.academicYear = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) throw new ApiError(400, 'Invalid academic year');
  const { rows, ...summary } = await buildReport(req, { academicYear: req.params.id });
  res.json({ success: true, data: summary });
});
