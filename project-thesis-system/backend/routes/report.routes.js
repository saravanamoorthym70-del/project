const router = require('express').Router();
const c = require('../controllers/reportController');
const v = require('../validators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { ROLES: R } = require('../utils/constants');

router.use(protect);
router.get('/summary', c.summary);
router.get('/department', authorize(R.HOD, R.ADMIN), c.department);
router.get('/academic-year/:id', authorize(R.HOD, R.ADMIN), v.id, validate, c.academicYear);
module.exports = router;
