const AuditLog = require('../models/AuditLog');
const asyncHandler = require('../utils/asyncHandler');
const { isStr, isId, parsePage, pageMeta } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, { defaultLimit: 25 });
  const q = req.query;
  const filter = {};
  if (isStr(q.entityType)) filter.entityType = q.entityType;
  if (isStr(q.action)) filter.action = q.action;
  if (isStr(q.actor) && isId(q.actor)) filter.actor = q.actor;
  if (isStr(q.entityId) && isId(q.entityId)) filter.entityId = q.entityId;
  if (isStr(q.from) || isStr(q.to)) {
    filter.createdAt = {};
    if (isStr(q.from) && !isNaN(Date.parse(q.from))) filter.createdAt.$gte = new Date(q.from);
    if (isStr(q.to) && !isNaN(Date.parse(q.to))) filter.createdAt.$lte = new Date(q.to);
  }
  const [items, total] = await Promise.all([
    AuditLog.find(filter).populate('actor', 'name email role').sort('-createdAt').skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);
  res.json({ success: true, data: items, meta: pageMeta(page, limit, total) });
});
