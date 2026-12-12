const router = require('express').Router();
const c = require('../controllers/documentController');
const v = require('../validators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { ROLES: R } = require('../utils/constants');

router.use(protect);
router.get('/:id/download', v.id, validate, c.download);
router.delete('/:id', authorize(R.STUDENT), v.id, validate, c.remove);
module.exports = router;
