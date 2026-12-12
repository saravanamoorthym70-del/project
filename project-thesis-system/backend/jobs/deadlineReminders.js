const cron = require('node-cron');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const { notify } = require('../services/notificationService');
const { getConfig } = require('../services/configService');
const { TERMINAL } = require('../utils/constants');
const logger = require('../utils/logger');

/** Reminds students about deadlines within N days (config), at most once a day per project. */
async function run() {
  const cfg = await getConfig();
  const now = new Date();
  const until = new Date(now.getTime() + cfg.deadlineReminderDays * 86400000);
  const projects = await Project.find({ deadline: { $gte: now, $lte: until }, status: { $nin: TERMINAL } }).select('title studentUser deadline');
  const since = new Date(now.getTime() - 20 * 3600 * 1000);
  let sent = 0;
  for (const p of projects) {
    const link = `/projects/${p._id}`;
    if (await Notification.exists({ user: p.studentUser, type: 'DEADLINE_REMINDER', link, createdAt: { $gte: since } })) continue;
    await notify([p.studentUser], { type: 'DEADLINE_REMINDER', title: `Deadline approaching: ${p.title}`, message: `Due on ${p.deadline.toDateString()}.`, link });
    sent += 1;
  }
  logger.info(`Deadline reminders sent: ${sent}`);
}
function start() {
  cron.schedule('0 8 * * *', () => run().catch((e) => logger.error('reminder job failed', e.message)));
}
module.exports = { start, run };
