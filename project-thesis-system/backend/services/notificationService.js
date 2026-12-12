const Notification = require('../models/Notification');
const User = require('../models/User');
const { getConfig } = require('./configService');
const { sendEmail } = require('./emailService');
const logger = require('../utils/logger');

/** Creates in-app notifications and (if enabled) emails. Never throws. */
async function notify(userIds, { type, title, message = '', link }) {
  try {
    const ids = [...new Set(userIds.filter(Boolean).map(String))];
    if (!ids.length) return;
    const docs = await Notification.insertMany(ids.map((user) => ({ user, type, title, message, link })));
    const cfg = await getConfig();
    if (!cfg.emailNotifications) return;
    const users = await User.find({ _id: { $in: ids } }).select('email');
    const sent = [];
    await Promise.all(users.map(async (u) => {
      if (await sendEmail(u.email, title, `${message}\n\nOpen the portal to view details.`)) sent.push(String(u._id));
    }));
    if (sent.length) await Notification.updateMany({ _id: { $in: docs.map((d) => d._id) }, user: { $in: sent } }, { emailSent: true });
  } catch (e) {
    logger.error('notify failed', e.message);
  }
}
module.exports = { notify };
