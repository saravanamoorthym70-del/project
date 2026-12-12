const router = require('express').Router();
const c = require('../controllers/auditController');
const { protect, authorize } = require('../middleware/auth');
const { ROLES: R } = require('../utils/constants');

router.get('/', protect, authorize(R.ADMIN), c.list);
module.exports = router;
