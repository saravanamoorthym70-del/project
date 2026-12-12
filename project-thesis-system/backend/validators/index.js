const { body, param, query } = require('express-validator');
const { ROLE_LIST, STUDENT_DOC_KINDS, PROJECT_TYPES } = require('../utils/constants');

const id = (name = 'id') => param(name).isMongoId().withMessage('Invalid id');
const password = body('password').isString().isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters')
  .matches(/[A-Za-z]/).withMessage('Password must contain a letter').matches(/\d/).withMessage('Password must contain a number');
const email = body('email').isString().trim().toLowerCase().isEmail().withMessage('Valid email is required').isLength({ max: 150 });
const name = body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters');

exports.id = [id()];

exports.register = [
  name, email, password,
  body('rollNumber').isString().trim().isLength({ min: 3, max: 30 }).withMessage('Roll number is required'),
  body('department').isMongoId().withMessage('Select a department'),
  body('academicYear').optional({ values: 'falsy' }).isMongoId(),
  body('semester').optional({ values: 'falsy' }).isInt({ min: 1, max: 12 }),
  body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Invalid phone number'),
];
exports.login = [email, body('password').isString().notEmpty().withMessage('Password is required')];
exports.changePassword = [
  body('currentPassword').isString().notEmpty(),
  body('newPassword').isString().isLength({ min: 8, max: 72 }).matches(/[A-Za-z]/).matches(/\d/).withMessage('New password must be 8+ characters with a letter and a number'),
];

exports.userCreate = [
  name, email, password,
  body('role').isIn(ROLE_LIST).withMessage('Invalid role'),
  body('department').optional({ values: 'falsy' }).isMongoId(),
  body('rollNumber').optional({ values: 'falsy' }).isString().trim().isLength({ min: 3, max: 30 }),
  body('academicYear').optional({ values: 'falsy' }).isMongoId(),
  body('semester').optional({ values: 'falsy' }).isInt({ min: 1, max: 12 }),
];
exports.userUpdate = [
  id(),
  body('name').optional().isString().trim().isLength({ min: 2, max: 100 }),
  body('role').optional().isIn(ROLE_LIST),
  body('department').optional({ values: 'falsy' }).isMongoId(),
  body('isActive').optional().isBoolean(),
  body('password').optional().isString().isLength({ min: 8, max: 72 }).matches(/[A-Za-z]/).matches(/\d/),
];

exports.department = [
  body('name').isString().trim().isLength({ min: 2, max: 120 }),
  body('code').isString().trim().isLength({ min: 2, max: 12 }),
  body('hod').optional({ values: 'falsy' }).isMongoId(),
];
exports.academicYear = [
  body('label').matches(/^\d{4}-\d{2}$/).withMessage('Use the format 2026-27'),
  body('startDate').isISO8601(), body('endDate').isISO8601(),
  body('isActive').optional().isBoolean(),
  body('submissionDeadline').optional({ values: 'falsy' }).isISO8601(),
];
exports.config = [
  body('maxFileSizeMB').optional().isInt({ min: 1, max: 200 }),
  body('emailNotifications').optional().isBoolean(),
  body('deadlineReminderDays').optional().isInt({ min: 1, max: 30 }),
  body('allowedExtensions').optional().isArray({ min: 1 }),
  body('allowedExtensions.*').optional().isIn(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'zip']),
];

const projectFields = (required) => {
  const opt = (c) => (required ? c : c.optional());
  return [
    opt(body('title')).isString().trim().isLength({ min: 5, max: 200 }).withMessage('Title must be 5-200 characters'),
    opt(body('abstract')).isString().trim().isLength({ min: 30, max: 3000 }).withMessage('Abstract must be 30-3000 characters'),
    opt(body('domain')).isString().trim().isLength({ min: 2, max: 100 }).withMessage('Domain is required'),
    body('description').optional().isString().isLength({ max: 10000 }),
    body('type').optional().isIn(PROJECT_TYPES),
  ];
};
exports.projectCreate = projectFields(true);
exports.projectUpdate = [id(), ...projectFields(false)];
exports.transition = [
  id(),
  body('action').isIn(['SUBMIT', 'RESUBMIT', 'SUBMIT_THESIS', 'START_REVIEW', 'APPROVE', 'REQUEST_CHANGES', 'REJECT', 'HOD_APPROVE', 'HOD_RETURN']).withMessage('Unknown action'),
  body('comment').optional().isString().isLength({ max: 2000 }),
  body('scores').optional().isObject(),
];
exports.assign = [id(), body('guideId').isMongoId().withMessage('Select a guide')];
exports.upload = [id(), body('kind').isIn(STUDENT_DOC_KINDS).withMessage(`kind must be one of ${STUDENT_DOC_KINDS.join(', ')}`)];
exports.similarity = [id(), body('percent').isFloat({ min: 0, max: 100 }).withMessage('Percent must be between 0 and 100')];
exports.progress = [id(), body('progressPercent').isInt({ min: 0, max: 100 })];
exports.deadline = [id(), body('deadline').optional({ values: 'null' }).isISO8601().withMessage('Invalid date')];
exports.listQuery = [query('page').optional().isInt({ min: 1 }), query('limit').optional().isInt({ min: 1, max: 100 })];
