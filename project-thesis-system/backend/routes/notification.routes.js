const router = require('express').Router();
const c = require('../controllers/notificationController');
const v = require('../validators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', v.listQuery, validate, c.list);
router.patch('/read-all', c.markAllRead);
router.patch('/:id/read', v.id, validate, c.markRead);
module.exports = router;
