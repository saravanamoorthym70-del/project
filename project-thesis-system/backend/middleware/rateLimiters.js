const rateLimit = require('express-rate-limit');

const json = (message) => ({ success: false, message });

exports.globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false,
  message: json('Too many requests, please try again later'),
});
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: json('Too many authentication attempts, please try again in 15 minutes'),
});
exports.uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false,
  message: json('Too many uploads, please slow down'),
});
