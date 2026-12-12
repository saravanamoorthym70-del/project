const router = require('express').Router();
const c = require('../controllers/metaController');
const v = require('../validators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { ROLES: R } = require('../utils/constants');

// Public: needed by the registration form.
router.get('/departments', c.listDepartments);
router.get('/academic-years', c.listYears);

const admin = [protect, authorize(R.ADMIN)];
router.post('/departments', admin, v.department, validate, c.createDepartment);
router.put('/departments/:id', admin, v.id, v.department, validate, c.updateDepartment);
router.delete('/departments/:id', admin, v.id, validate, c.deleteDepartment);
router.post('/academic-years', admin, v.academicYear, validate, c.createYear);
router.put('/academic-years/:id', admin, v.id, v.academicYear, validate, c.updateYear);
router.delete('/academic-years/:id', admin, v.id, validate, c.deleteYear);

router.get('/config', protect, c.getConfig);
router.put('/config', admin, v.config, validate, c.updateConfig);
module.exports = router;
