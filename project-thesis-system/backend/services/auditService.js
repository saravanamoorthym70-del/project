const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

/** Never throws: auditing must not break the request it records. */
module.exports = async function audit(req, action, entityType, entityId, meta = {}, actorOverride) {
  try {
    const actor = actorOverride || req?.user;
    await AuditLog.create({
      actor: actor?._id, actorRole: actor?.role, action, entityType, entityId, meta,
      ip: req?.ip, userAgent: req?.headers?.['user-agent']?.slice(0, 250),
    });
  } catch (e) {
    logger.error('audit failed', e.message);
  }
};
