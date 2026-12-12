import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Download, Eye, FileText, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { documentApi, downloadFile, metaApi, previewPdf, projectApi, userApi } from '../../services/endpoints';
import { errMsg } from '../../services/api';
import FileUploader from '../../components/FileUploader';
import { ErrorBox, Field, Modal, PageLoader, ProgressBar, Spinner, StatusBadge } from '../../components/ui';
import { DOC_KIND_LABEL, STATUS_META, fmtBytes, fmtDate, fmtDateTime, isOverdue } from '../../utils/format';

const RUBRIC = [['originality', 'Originality'], ['methodology', 'Methodology'], ['implementation', 'Implementation'], ['documentation', 'Documentation'], ['presentation', 'Presentation']];
const KINDS = { PROPOSAL: ['PROPOSAL', 'SUPPORTING', 'SOURCE'], THESIS: ['THESIS', 'SOURCE', 'SUPPORTING'] };

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => projectApi.get(id), [id]);
  const cfg = useFetch(metaApi.config, []);
  const [dialog, setDialog] = useState(null); // an action descriptor
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const { project: p, documents, reviews, assignments, submissions, permissions: perm } = data;
  const openSubs = new Set(submissions.filter((s) => s.status === 'OPEN').map((s) => s._id));
  const guard = async (fn, ok) => { try { await fn(); if (ok) toast.success(ok); reload(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-800"><ArrowLeft className="h-4 w-4" />All projects</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{p.title}</h1>
          <p className="mt-1 text-sm text-ink-500">{p.domain} · {p.type} · {p.department?.code} · {p.academicYear?.label}</p>
        </div>
        <StatusBadge status={p.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card card-pad">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Details</h2>{perm.canEdit && <Link to={`/student/projects/${p._id}/edit`} className="btn-secondary"><Pencil className="h-4 w-4" />Edit</Link>}</div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{p.abstract}</p>
            {p.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-700">{p.description}</p>}
            <dl className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Info k="Student" v={`${p.studentUser?.name} (${p.student?.rollNumber})`} />
              <Info k="Guide" v={p.guide?.name || 'Not assigned yet'} />
              <Info k="Deadline" v={<span className={isOverdue(p) ? 'font-medium text-red-600' : ''}>{fmtDate(p.deadline)}{isOverdue(p) && ' — overdue'}</span>} />
              <Info k="Version" v={p.currentVersion ? `v${p.currentVersion}` : '—'} />
              <Info k="Similarity" v={p.similarity?.percent !== undefined ? `${p.similarity.percent}% (checked ${fmtDate(p.similarity.checkedAt)})` : 'Not recorded'} />
              <Info k="Evaluation score" v={p.evaluationScore !== undefined ? `${p.evaluationScore} / 100` : '—'} />
            </dl>
            <ProgressBar value={p.progressPercent} className="mt-5" />
          </section>

          <section className="card">
            <h2 className="border-b border-ink-200 px-5 py-3 font-semibold">Documents</h2>
            {documents.length === 0 ? <p className="px-5 py-8 text-center text-sm text-ink-500">No documents uploaded yet.</p> : (
              <ul className="divide-y divide-ink-100">
                {documents.map((d) => (
                  <li key={d._id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <FileText className="h-5 w-5 shrink-0 text-ink-400" aria-hidden />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{d.originalName}</p><p className="text-xs text-ink-500">{DOC_KIND_LABEL[d.kind]} · v{d.version} · {fmtBytes(d.size)} · {d.uploadedBy?.name} · {fmtDateTime(d.createdAt)}</p></div>
                    <div className="flex gap-1">
                      {d.extension === 'pdf' && <button className="btn-ghost !p-2" aria-label={`Preview ${d.originalName}`} onClick={() => previewPdf(d._id).catch((e) => toast.error(errMsg(e)))}><Eye className="h-4 w-4" /></button>}
                      <button className="btn-ghost !p-2" aria-label={`Download ${d.originalName}`} onClick={() => downloadFile(`/documents/${d._id}/download`, d.originalName).catch((e) => toast.error(errMsg(e)))}><Download className="h-4 w-4" /></button>
                      {perm.canUpload && openSubs.has(d.submission) && <button className="btn-ghost !p-2 text-red-600" aria-label={`Remove ${d.originalName}`} onClick={() => guard(() => documentApi.remove(d._id), 'Document removed')}><Trash2 className="h-4 w-4" /></button>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {perm.canUpload && <UploadPanel project={p} maxMB={cfg.data?.maxFileSizeMB} onDone={reload} />}
          </section>

          {reviews.length > 0 && (
            <section className="card">
              <h2 className="border-b border-ink-200 px-5 py-3 font-semibold">Feedback</h2>
              <ul className="divide-y divide-ink-100">
                {reviews.map((r) => (
                  <li key={r._id} className="px-5 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{r.reviewer?.name} <span className="font-normal text-ink-500">({r.reviewerRole})</span></span><span className="text-xs text-ink-500">{fmtDateTime(r.createdAt)}</span></div>
                    <p className="mt-1"><span className={`font-medium ${r.decision === 'APPROVED' ? 'text-emerald-700' : r.decision === 'REJECTED' ? 'text-red-700' : 'text-orange-700'}`}>{r.decision.replace('_', ' ')}</span>{r.totalScore !== undefined && ` · score ${r.totalScore}/100`}</p>
                    {r.comments && <p className="mt-1 whitespace-pre-wrap text-ink-700">{r.comments}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card card-pad">
            <h2 className="mb-4 font-semibold">History</h2>
            <ol className="space-y-4 border-l-2 border-ink-200 pl-5">
              {[...p.statusHistory].reverse().map((h, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600" />
                  <p className="text-sm font-medium">{h.from ? `${STATUS_META[h.from]?.label || h.from} → ` : ''}{STATUS_META[h.to]?.label || h.to}</p>
                  <p className="text-xs text-ink-500">{fmtDateTime(h.at)} · {h.byRole}</p>
                  {h.comment && <p className="mt-1 text-sm text-ink-700">“{h.comment}”</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          {(perm.actions.length > 0 || perm.canDownloadReceipt) && (
            <section className="card card-pad space-y-2">
              <h2 className="mb-1 font-semibold">Actions</h2>
              {perm.actions.map((a, i) => (
                <button key={a.action} className={`w-full ${['REJECT', 'HOD_RETURN'].includes(a.action) ? 'btn-secondary text-red-700' : i === 0 ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setDialog(a)}>{a.label}</button>
              ))}
              {perm.canDownloadReceipt && <button className="btn-secondary w-full" onClick={() => downloadFile(`/projects/${p._id}/receipt`, `receipt-${p._id}.pdf`).catch((e) => toast.error(errMsg(e)))}><Download className="h-4 w-4" />Download receipt</button>}
            </section>
          )}
          {perm.canAssign && <AssignPanel project={p} assignments={assignments} onDone={reload} />}
          {perm.canManageMeta && <MetaPanel project={p} role={user.role} onDone={reload} />}
        </aside>
      </div>

      <ActionDialog action={dialog} project={p} onClose={() => setDialog(null)} onDone={() => { setDialog(null); reload(); }} />
    </>
  );
}

const Info = ({ k, v }) => <div><dt className="text-xs text-ink-500">{k}</dt><dd>{v}</dd></div>;

function UploadPanel({ project, maxMB, onDone }) {
  const kinds = KINDS[project.stage];
  const [kind, setKind] = useState(kinds[0]);
  return (
    <div className="border-t border-ink-200 p-5">
      <div className="mb-3 max-w-xs"><Field label="Document type"><select className="input" value={kind} onChange={(e) => setKind(e.target.value)}>{kinds.map((k) => <option key={k} value={k}>{DOC_KIND_LABEL[k]}</option>)}</select></Field></div>
      <FileUploader maxMB={maxMB || 25} onUpload={(files, prog) => projectApi.upload(project._id, kind, files, prog)} onDone={onDone} />
    </div>
  );
}

function AssignPanel({ project, assignments, onDone }) {
  const { data } = useFetch(() => userApi.list({ role: 'GUIDE', department: project.department?._id, isActive: 'true', limit: 100 }), [project._id]);
  const [guideId, setGuideId] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try { await projectApi.assign(project._id, guideId); toast.success('Guide assigned'); setGuideId(''); onDone(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <section className="card card-pad">
      <h2 className="mb-3 font-semibold">{project.guide ? 'Reassign guide' : 'Assign guide'}</h2>
      <select className="input" value={guideId} onChange={(e) => setGuideId(e.target.value)} aria-label="Guide">
        <option value="">Select a guide…</option>
        {data?.data.filter((g) => g._id !== project.guide?._id).map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}
      </select>
      <button className="btn-primary mt-3 w-full" disabled={!guideId || busy} onClick={save}>{busy ? <Spinner /> : 'Assign'}</button>
      {assignments.length > 0 && <ul className="mt-4 space-y-1 text-xs text-ink-500">{assignments.map((a) => <li key={a._id}>{a.guide?.name} · {fmtDate(a.assignedAt)}{a.active ? ' (current)' : ''}</li>)}</ul>}
    </section>
  );
}

function MetaPanel({ project, role, onDone }) {
  const [percent, setPercent] = useState(project.similarity?.percent ?? '');
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(project.progressPercent);
  const [deadline, setDeadline] = useState(project.deadline ? project.deadline.slice(0, 10) : '');
  const run = async (fn, ok) => { try { await fn(); toast.success(ok); onDone(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <section className="card card-pad space-y-5">
      <div>
        <h2 className="mb-2 font-semibold">Similarity report</h2>
        <input className="input" type="number" min="0" max="100" step="0.1" placeholder="Similarity %" value={percent} onChange={(e) => setPercent(e.target.value)} aria-label="Similarity percent" />
        <input className="mt-2 block w-full text-sm" type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} aria-label="Similarity report file" />
        <button className="btn-secondary mt-2 w-full" disabled={percent === ''} onClick={() => run(() => projectApi.similarity(project._id, percent, file), 'Similarity saved')}>Save report</button>
      </div>
      <div>
        <h2 className="mb-2 font-semibold">Progress</h2>
        <input type="range" min="0" max="100" step="5" value={progress} onChange={(e) => setProgress(+e.target.value)} className="w-full" aria-label="Progress percent" />
        <div className="flex items-center justify-between text-sm"><span>{progress}%</span><button className="btn-secondary" onClick={() => run(() => projectApi.progress(project._id, progress), 'Progress updated')}>Update</button></div>
      </div>
      {['HOD', 'ADMIN'].includes(role) && (
        <div>
          <h2 className="mb-2 font-semibold">Deadline</h2>
          <input className="input" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-label="Deadline" />
          <button className="btn-secondary mt-2 w-full" onClick={() => run(() => projectApi.deadline(project._id, deadline || null), 'Deadline updated')}>Save deadline</button>
        </div>
      )}
    </section>
  );
}

function ActionDialog({ action, project, onClose, onDone }) {
  const [comment, setComment] = useState('');
  const [scores, setScores] = useState({});
  const [busy, setBusy] = useState(false);
  if (!action) return null;
  const needScores = action.requiresScores;
  const total = RUBRIC.reduce((a, [k]) => a + (Number(scores[k]) || 0), 0);
  const submit = async () => {
    setBusy(true);
    try {
      await projectApi.transition(project._id, { action: action.action, comment: comment.trim() || undefined, scores: needScores ? scores : undefined });
      toast.success(`${action.label}: done`);
      setComment(''); setScores({}); onDone();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const valid = (!action.commentRequired || comment.trim().length >= 5) && (!needScores || RUBRIC.every(([k]) => scores[k] !== undefined && scores[k] !== '' && +scores[k] >= 0 && +scores[k] <= 20));
  return (
    <Modal open title={action.label} onClose={onClose} wide={needScores}>
      <div className="space-y-4">
        {needScores && (
          <div>
            <p className="label">Evaluation (each 0–20) — total {total}/100</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {RUBRIC.map(([k, label]) => <Field key={k} label={label}><input className="input" type="number" min="0" max="20" value={scores[k] ?? ''} onChange={(e) => setScores({ ...scores, [k]: e.target.value })} /></Field>)}
            </div>
          </div>
        )}
        <Field label={action.commentRequired ? 'Comment (required)' : 'Comment (optional)'} hint={action.commentRequired ? 'Explain what the student should change. At least 5 characters.' : undefined}>
          <textarea className="input" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} />
        </Field>
        <div className="flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className={['REJECT'].includes(action.action) ? 'btn-danger' : 'btn-primary'} disabled={!valid || busy} onClick={submit}>{busy ? <Spinner /> : action.label}</button>
        </div>
      </div>
    </Modal>
  );
}
