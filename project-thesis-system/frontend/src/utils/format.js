export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtBytes = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

export const STATUS_META = {
  DRAFT: { label: 'Draft', cls: 'bg-ink-100 text-ink-700' },
  PROPOSAL_SUBMITTED: { label: 'Proposal submitted', cls: 'bg-sky-100 text-sky-800' },
  UNDER_REVIEW: { label: 'Under review', cls: 'bg-amber-100 text-amber-800' },
  MODIFICATIONS_REQUESTED: { label: 'Changes requested', cls: 'bg-orange-100 text-orange-800' },
  PROPOSAL_APPROVED: { label: 'Proposal approved', cls: 'bg-emerald-100 text-emerald-800' },
  THESIS_SUBMITTED: { label: 'Thesis submitted', cls: 'bg-sky-100 text-sky-800' },
  GUIDE_APPROVED: { label: 'Guide approved', cls: 'bg-teal-100 text-teal-800' },
  HOD_REVIEW: { label: 'HOD review', cls: 'bg-violet-100 text-violet-800' },
  COMPLETED: { label: 'Completed', cls: 'bg-emerald-600 text-white' },
  REJECTED: { label: 'Rejected', cls: 'bg-red-100 text-red-800' },
};
export const STATUS_OPTIONS = Object.entries(STATUS_META).map(([value, m]) => ({ value, label: m.label }));
export const TERMINAL = ['COMPLETED', 'REJECTED'];
export const isOverdue = (p) => p?.deadline && new Date(p.deadline) < new Date() && !TERMINAL.includes(p.status);
export const DOC_KIND_LABEL = { PROPOSAL: 'Proposal', THESIS: 'Thesis', SOURCE: 'Source code', SUPPORTING: 'Supporting file', SIMILARITY_REPORT: 'Similarity report' };
export const ROLE_LABEL = { STUDENT: 'Student', GUIDE: 'Guide', HOD: 'Head of Department', ADMIN: 'Administrator' };
export const HOME = { STUDENT: '/student', GUIDE: '/guide', HOD: '/hod', ADMIN: '/admin' };
