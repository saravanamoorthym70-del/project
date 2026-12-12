const { T, describe: describeProject, getRule, target } = require('../services/workflowService');
const { S, ROLES: R } = require('../utils/constants');

const project = (over = {}) => ({
  _id: 'p1', status: S.DRAFT, stage: 'PROPOSAL',
  studentUser: 'u-student', guide: 'u-guide', department: 'd1', ...over,
});
const user = (role, id) => ({ _id: id, role, department: 'd1' });

describe('workflow state machine', () => {
  test('every transition target is a known status', () => {
    const known = Object.values(S);
    Object.values(T).forEach((acts) => Object.values(acts).forEach((r) => {
      [target(r, { stage: 'PROPOSAL' }), target(r, { stage: 'THESIS' })].forEach((t) => expect(known).toContain(t));
    }));
  });
  test('terminal states have no outgoing actions', () => {
    expect(T[S.COMPLETED]).toBeUndefined();
    expect(T[S.REJECTED]).toBeUndefined();
  });
  test('student can submit a draft, but not approve it', () => {
    expect(getRule(S.DRAFT, 'SUBMIT').roles).toEqual([R.STUDENT]);
    expect(getRule(S.DRAFT, 'APPROVE')).toBeUndefined();
  });
  test('guide approval routes to HOD only at the thesis stage', () => {
    const rule = getRule(S.UNDER_REVIEW, 'APPROVE');
    expect(target(rule, { stage: 'PROPOSAL' })).toBe(S.PROPOSAL_APPROVED);
    expect(target(rule, { stage: 'THESIS' })).toBe(S.HOD_REVIEW);
  });
  test('rejecting or requesting changes requires a comment', () => {
    expect(getRule(S.UNDER_REVIEW, 'REJECT').commentRequired).toBe(true);
    expect(getRule(S.UNDER_REVIEW, 'REQUEST_CHANGES').commentRequired).toBe(true);
    expect(getRule(S.HOD_REVIEW, 'HOD_RETURN').commentRequired).toBe(true);
  });
  test('only HOD/admin can give final approval', () => {
    expect(getRule(S.HOD_REVIEW, 'HOD_APPROVE').roles).toEqual([R.HOD, R.ADMIN]);
  });
});

describe('describe() permissions', () => {
  test('owner student sees SUBMIT on a draft and can edit/upload', () => {
    const d = describeProject(project(), { ...user(R.STUDENT, 'u-student') });
    expect(d.actions.map((a) => a.action)).toEqual(['SUBMIT']);
    expect(d.canEdit && d.canUpload).toBe(true);
  });
  test("another student gets no actions", () => {
    const d = describeProject(project(), user(R.STUDENT, 'someone-else'));
    expect(d.actions).toEqual([]);
    expect(d.canEdit).toBe(false);
  });
  test('unassigned guide gets no actions; assigned guide can approve', () => {
    const p = project({ status: S.UNDER_REVIEW });
    expect(describeProject(p, user(R.GUIDE, 'other-guide')).actions).toEqual([]);
    expect(describeProject(p, user(R.GUIDE, 'u-guide')).actions.map((a) => a.action).sort()).toEqual(['APPROVE', 'REJECT', 'REQUEST_CHANGES']);
  });
  test('thesis approval flags that scores are required', () => {
    const a = describeProject(project({ status: S.UNDER_REVIEW, stage: 'THESIS' }), user(R.GUIDE, 'u-guide')).actions.find((x) => x.action === 'APPROVE');
    expect(a.requiresScores).toBe(true);
  });
  test('HOD from another department cannot act', () => {
    const d = describeProject(project({ status: S.HOD_REVIEW }), { _id: 'h', role: R.HOD, department: 'other' });
    expect(d.actions).toEqual([]);
  });
  test('receipt only for completed projects', () => {
    expect(describeProject(project({ status: S.COMPLETED }), user(R.STUDENT, 'u-student')).canDownloadReceipt).toBe(true);
    expect(describeProject(project({ status: S.HOD_REVIEW }), user(R.STUDENT, 'u-student')).canDownloadReceipt).toBe(false);
  });
});
