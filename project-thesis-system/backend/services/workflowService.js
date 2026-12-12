const ApiError = require('../utils/ApiError');
const Submission = require('../models/Submission');
const Document = require('../models/Document');
const Review = require('../models/Review');
const Department = require('../models/Department');
const audit = require('./auditService');
const { notify } = require('./notificationService');
const { canAccess, same } = require('../utils/projectAccess');
const { ROLES: R, S, TERMINAL, RUBRIC, progressFor } = require('../utils/constants');

/**
 * The workflow state machine. Every status change in the system goes through `perform`,
 * so invalid transitions are impossible regardless of what the client sends.
 */
const T = {
  [S.DRAFT]: { SUBMIT: { roles: [R.STUDENT], to: S.PROPOSAL_SUBMITTED } },
  [S.PROPOSAL_SUBMITTED]: { START_REVIEW: { roles: [R.GUIDE], to: S.UNDER_REVIEW } },
  [S.UNDER_REVIEW]: {
    APPROVE: { roles: [R.GUIDE], to: (p) => (p.stage === 'THESIS' ? S.HOD_REVIEW : S.PROPOSAL_APPROVED) },
    REQUEST_CHANGES: { roles: [R.GUIDE], to: S.MODIFICATIONS_REQUESTED, commentRequired: true },
    REJECT: { roles: [R.GUIDE], to: S.REJECTED, commentRequired: true },
  },
  [S.MODIFICATIONS_REQUESTED]: { RESUBMIT: { roles: [R.STUDENT], to: S.UNDER_REVIEW } },
  [S.PROPOSAL_APPROVED]: { SUBMIT_THESIS: { roles: [R.STUDENT], to: S.THESIS_SUBMITTED } },
  [S.THESIS_SUBMITTED]: { START_REVIEW: { roles: [R.GUIDE], to: S.UNDER_REVIEW } },
  [S.HOD_REVIEW]: {
    HOD_APPROVE: { roles: [R.HOD, R.ADMIN], to: S.COMPLETED },
    HOD_RETURN: { roles: [R.HOD, R.ADMIN], to: S.MODIFICATIONS_REQUESTED, commentRequired: true },
  },
};

const LABELS = {
  SUBMIT: 'Submit proposal', RESUBMIT: 'Resubmit for review', SUBMIT_THESIS: 'Submit thesis', START_REVIEW: 'Start review',
  APPROVE: 'Approve', REQUEST_CHANGES: 'Request modifications', REJECT: 'Reject', HOD_APPROVE: 'Give final approval', HOD_RETURN: 'Return for revision',
};
const NEEDS_KIND = { SUBMIT: 'PROPOSAL', SUBMIT_THESIS: 'THESIS', RESUBMIT: null };
const DECISION = { APPROVE: 'APPROVED', HOD_APPROVE: 'APPROVED', REJECT: 'REJECTED', REQUEST_CHANGES: 'CHANGES_REQUESTED', HOD_RETURN: 'CHANGES_REQUESTED' };

const target = (rule, project) => (typeof rule.to === 'function' ? rule.to(project) : rule.to);
const getRule = (status, action) => (T[status] || {})[action];

/** Is the user the student/guide/HOD of this project (or an admin)? */
const isParty = (project, user) => canAccess(project, user);

/** What this user may do with this project right now. Sent to the client so UI mirrors server rules. */
function describe(project, user) {
  const party = isParty(project, user);
  const actions = party
    ? Object.entries(T[project.status] || {})
        .filter(([, r]) => r.roles.includes(user.role))
        .map(([action, r]) => ({ action, label: LABELS[action], commentRequired: !!r.commentRequired, requiresScores: action === 'APPROVE' && project.stage === 'THESIS' }))
    : [];
  const open = !TERMINAL.includes(project.status);
  return {
    actions,
    canEdit: user.role === R.STUDENT && party && [S.DRAFT, S.MODIFICATIONS_REQUESTED].includes(project.status),
    canUpload: user.role === R.STUDENT && party && [S.DRAFT, S.MODIFICATIONS_REQUESTED, S.PROPOSAL_APPROVED].includes(project.status),
    canAssign: [R.HOD, R.ADMIN].includes(user.role) && party && open,
    canManageMeta: party && open && (user.role !== R.STUDENT),
    canDownloadReceipt: project.status === S.COMPLETED && party,
  };
}

function parseScores(scores) {
  if (!scores || typeof scores !== 'object') return null;
  const out = {};
  let total = 0;
  for (const k of RUBRIC) {
    const v = Number(scores[k]);
    if (!Number.isFinite(v) || v < 0 || v > 20) throw new ApiError(422, `Score "${k}" must be a number between 0 and 20`);
    out[k] = v;
    total += v;
  }
  return { rubric: out, total };
}

async function finalizeSubmission(project, action, comment) {
  const sub = await Submission.findOne({ project: project._id, status: 'OPEN' });
  if (!sub || !sub.documents.length) throw new ApiError(422, 'Upload at least one document before submitting');
  const need = NEEDS_KIND[action];
  if (need && !(await Document.countDocuments({ _id: { $in: sub.documents }, kind: need }))) {
    throw new ApiError(422, `A ${need.toLowerCase()} document is required before submitting`);
  }
  sub.status = 'SUBMITTED';
  sub.submittedAt = new Date();
  sub.note = comment;
  await sub.save();
  project.currentVersion = sub.version;
  return sub;
}

async function recipientsFor(action, project, actor) {
  const student = project.studentUser;
  const guide = project.guide;
  const dept = await Department.findById(project.department).select('hod');
  const hod = dept?.hod;
  const map = {
    SUBMIT: [hod, guide], RESUBMIT: [guide], SUBMIT_THESIS: [guide], START_REVIEW: [student],
    APPROVE: [student, hod], REQUEST_CHANGES: [student], REJECT: [student],
    HOD_APPROVE: [student, guide], HOD_RETURN: [student, guide],
  };
  return (map[action] || []).filter((id) => id && String(id) !== String(actor._id));
}

/**
 * Executes a transition. `project` must be a loaded (unpopulated) Project document.
 * Order: validate everything first, then apply side effects.
 */
async function perform({ project, action, actor, comment, scores, req }) {
  const rule = getRule(project.status, action);
  if (!rule) throw new ApiError(409, `Action ${action} is not allowed while the project is ${project.status}`);
  if (!rule.roles.includes(actor.role)) throw new ApiError(403, 'Your role cannot perform this action');
  if (!isParty(project, actor)) throw new ApiError(403, 'You are not assigned to this project');
  const note = typeof comment === 'string' ? comment.trim() : '';
  if (rule.commentRequired && note.length < 5) throw new ApiError(422, 'A comment of at least 5 characters is required');

  const parsedScores = action === 'APPROVE' && project.stage === 'THESIS' ? parseScores(scores) : null;
  if (action === 'APPROVE' && project.stage === 'THESIS' && !parsedScores) throw new ApiError(422, 'Evaluation scores are required to approve a thesis');

  const from = project.status;
  const to = target(rule, project);
  const now = new Date();

  let submission = null;
  if (action in NEEDS_KIND) submission = await finalizeSubmission(project, action, note);
  else if (DECISION[action]) submission = await Submission.findOne({ project: project._id, status: 'SUBMITTED' }).sort({ submittedAt: -1 });

  const history = [{ from, to: from === S.UNDER_REVIEW && action === 'APPROVE' && to === S.HOD_REVIEW ? S.GUIDE_APPROVED : to, action, by: actor._id, byRole: actor.role, at: now, comment: note }];
  if (from === S.UNDER_REVIEW && action === 'APPROVE' && to === S.HOD_REVIEW) {
    history.push({ from: S.GUIDE_APPROVED, to: S.HOD_REVIEW, action: 'AUTO_FORWARD', byRole: 'SYSTEM', at: now, comment: 'Forwarded to HOD for final approval' });
  }

  project.status = to;
  if (to === S.PROPOSAL_APPROVED) project.stage = 'THESIS';
  if (to === S.COMPLETED) project.completedAt = now;
  project.progressPercent = progressFor(to, project.stage);
  if (parsedScores) {
    project.evaluationScore = parsedScores.total;
    project.evaluationBreakdown = parsedScores.rubric;
  }
  project.statusHistory.push(...history);
  await project.save();

  let review = null;
  if (DECISION[action]) {
    review = await Review.create({
      project: project._id, submission: submission?._id, reviewer: actor._id,
      reviewerRole: actor.role, decision: DECISION[action], comments: note,
      rubricScores: parsedScores?.rubric, totalScore: parsedScores?.total,
    });
  }

  await audit(req, `PROJECT_${action}`, 'Project', project._id, { from, to, comment: note || undefined }, actor);
  const recipients = await recipientsFor(action, project, actor);
  await notify(recipients, {
    type: 'STATUS_CHANGE',
    title: `${project.title}: ${LABELS[action]}`,
    message: `Status changed from ${from} to ${to}.${note ? ` Comment: ${note}` : ''}`,
    link: `/projects/${project._id}`,
  });
  return { project, review };
}

module.exports = { T, LABELS, describe, perform, isParty, getRule, target, parseScores, same };
