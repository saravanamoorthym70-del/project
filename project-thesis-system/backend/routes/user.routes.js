const router = require('express').Router();
const c = require('../controllers/userController');
const v = require('../validators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { ROLES: R } = require('../utils/constants');

router.use(protect, authorize(R.ADMIN, R.HOD));
router.get('/', v.listQuery, validate, c.list);
router.post('/', v.userCreate, validate, c.create);
router.patch('/:id', v.userUpdate, validate, c.update);
module.exports = router;
