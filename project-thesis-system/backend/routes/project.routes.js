const router = require('express').Router();
const c = require('../controllers/projectController');
const v = require('../validators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { uploadMany, uploadOne, fileGuard } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiters');
const { ROLES: R } = require('../utils/constants');

router.use(protect);
router.get('/', v.listQuery, validate, c.list);
router.post('/', authorize(R.STUDENT), v.projectCreate, validate, c.create);
router.get('/:id', v.id, validate, c.getOne);
router.put('/:id', authorize(R.STUDENT), v.projectUpdate, validate, c.update);
router.post('/:id/transition', v.transition, validate, c.transition);
router.post('/:id/assign', authorize(R.HOD, R.ADMIN), v.assign, validate, c.assignGuide);
// multer must run before validators so multipart fields are parsed
router.post('/:id/documents', authorize(R.STUDENT), uploadLimiter, uploadMany('files', 5), fileGuard, v.upload, validate, c.uploadDocuments);
router.post('/:id/similarity', authorize(R.GUIDE, R.HOD, R.ADMIN), uploadLimiter, uploadOne('report'), fileGuard, v.similarity, validate, c.setSimilarity);
router.patch('/:id/progress', authorize(R.GUIDE, R.HOD, R.ADMIN), v.progress, validate, c.setProgress);
router.patch('/:id/deadline', authorize(R.HOD, R.ADMIN), v.deadline, validate, c.setDeadline);
router.get('/:id/receipt', v.id, validate, c.receipt);
module.exports = router;
