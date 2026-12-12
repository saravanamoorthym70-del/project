const router = require('express').Router();

router.get('/health', (_req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));
// Vercel Cron calls this with `Authorization: Bearer $CRON_SECRET`.
router.get('/cron/deadline-reminders', async (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  const given = String(req.headers.authorization || '');
  const expected = `Bearer ${secret}`;
  const ok = secret && given.length === expected.length && require('crypto').timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!ok) return res.status(401).json({ success: false, message: 'Unauthorized' });
  try { await require('../jobs/deadlineReminders').run(); res.json({ success: true }); } catch (e) { next(e); }
});
router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/projects', require('./project.routes'));
router.use('/documents', require('./document.routes'));
router.use('/notifications', require('./notification.routes'));
router.use('/reports', require('./report.routes'));
router.use('/audit-logs', require('./audit.routes'));
router.use('/', require('./meta.routes')); // /departments, /academic-years, /config
module.exports = router;
