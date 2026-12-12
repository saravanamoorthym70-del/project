const { ROLES: R } = require('./constants');

const same = (a, b) => !!a && !!b && String(a._id || a) === String(b._id || b);

/** Mongo filter limiting projects to those the user may see. */
function scopeFilter(user) {
  switch (user.role) {
    case R.STUDENT: return { studentUser: user._id };
    case R.GUIDE: return { guide: user._id };
    case R.HOD: return user.department ? { department: user.department } : { _id: null };
    default: return {};
  }
}
function canAccess(project, user) {
  switch (user.role) {
    case R.STUDENT: return same(project.studentUser, user._id);
    case R.GUIDE: return same(project.guide, user._id);
    case R.HOD: return same(project.department, user.department);
    case R.ADMIN: return true;
    default: return false;
  }
}
module.exports = { scopeFilter, canAccess, same };
