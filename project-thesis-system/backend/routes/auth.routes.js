const router = require('express').Router();
const c = require('../controllers/authController');
const v = require('../validators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiters');

router.post('/register', authLimiter, v.register, validate, c.register);
router.post('/login', authLimiter, v.login, validate, c.login);
router.post('/refresh', authLimiter, c.refresh);
router.post('/logout', c.logout);
router.get('/me', protect, c.me);
router.patch('/change-password', protect, v.changePassword, validate, c.changePassword);
module.exports = router;
