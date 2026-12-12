const mongoose = require('mongoose');

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isStr = (v) => typeof v === 'string' && v.length > 0;
const isId = (v) => typeof v === 'string' && mongoose.Types.ObjectId.isValid(v) && String(new mongoose.Types.ObjectId(v)) === v;
const oid = (v) => new mongoose.Types.ObjectId(v);

function parsePage(q, { defaultLimit = 10, maxLimit = 100 } = {}) {
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}
function parseSort(q, allowed, fallback) {
  const s = isStr(q.sort) ? q.sort : fallback;
  return allowed.includes(s.replace(/^-/, '')) ? s : fallback;
}
const pageMeta = (page, limit, total) => ({ page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) });

/** Guards against spreadsheet formula injection in CSV exports. */
function csvCell(v) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
module.exports = { escapeRegex, isStr, isId, oid, parsePage, parseSort, pageMeta, csvCell };
