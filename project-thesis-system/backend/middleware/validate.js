const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

module.exports = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  next(new ApiError(422, 'Validation failed', result.array().map((e) => ({ field: e.path, message: e.msg }))));
};
