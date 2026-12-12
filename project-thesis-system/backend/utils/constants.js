const ROLES = { STUDENT: 'STUDENT', GUIDE: 'GUIDE', HOD: 'HOD', ADMIN: 'ADMIN' };

const S = {
  DRAFT: 'DRAFT',
  PROPOSAL_SUBMITTED: 'PROPOSAL_SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  MODIFICATIONS_REQUESTED: 'MODIFICATIONS_REQUESTED',
  PROPOSAL_APPROVED: 'PROPOSAL_APPROVED',
  THESIS_SUBMITTED: 'THESIS_SUBMITTED',
  GUIDE_APPROVED: 'GUIDE_APPROVED',
  HOD_REVIEW: 'HOD_REVIEW',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
};

const DOC_KINDS = ['PROPOSAL', 'THESIS', 'SOURCE', 'SUPPORTING', 'SIMILARITY_REPORT'];
const STUDENT_DOC_KINDS = ['PROPOSAL', 'THESIS', 'SOURCE', 'SUPPORTING'];

/** Extension -> content types (detected from magic bytes) acceptable for it. */
const ALLOWED_TYPES = {
  pdf: ['pdf'],
  doc: ['cfb'], // legacy OLE2 container
  docx: ['docx', 'zip'],
  ppt: ['cfb'],
  pptx: ['pptx', 'zip'],
  zip: ['zip'],
};
const DOWNLOAD_MIME = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  zip: 'application/zip',
};
const RUBRIC = ['originality', 'methodology', 'implementation', 'documentation', 'presentation'];
const TERMINAL = [S.COMPLETED, S.REJECTED];

function progressFor(status, stage) {
  const map = {
    DRAFT: 5, PROPOSAL_SUBMITTED: 15, UNDER_REVIEW: stage === 'THESIS' ? 70 : 30,
    MODIFICATIONS_REQUESTED: stage === 'THESIS' ? 65 : 25, PROPOSAL_APPROVED: 45, THESIS_SUBMITTED: 60,
    GUIDE_APPROVED: 85, HOD_REVIEW: 90, COMPLETED: 100, REJECTED: 0,
  };
  return map[status] ?? 0;
}

module.exports = {
  ROLES, ROLE_LIST: Object.values(ROLES), S, STATUS_LIST: Object.values(S), TERMINAL,
  DOC_KINDS, STUDENT_DOC_KINDS, ALLOWED_TYPES, DOWNLOAD_MIME, RUBRIC, progressFor,
  PROJECT_TYPES: ['PROJECT', 'THESIS', 'PAPER'], STAGES: ['PROPOSAL', 'THESIS'],
};
