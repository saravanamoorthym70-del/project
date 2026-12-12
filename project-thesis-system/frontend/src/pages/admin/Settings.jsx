import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { metaApi } from '../../services/endpoints';
import { errMsg } from '../../services/api';
import { ErrorBox, Field, PageHeader, PageLoader, Spinner } from '../../components/ui';
import { fmtDate } from '../../utils/format';

const run = async (fn, ok, done) => { try { await fn(); toast.success(ok); done(); } catch (e) { toast.error(errMsg(e)); } };

export default function Settings() {
  const depts = useFetch(metaApi.departments, []);
  const years = useFetch(metaApi.years, []);
  const cfg = useFetch(metaApi.config, []);
  if (depts.loading || years.loading || cfg.loading) return <PageLoader />;
  const err = depts.error || years.error || cfg.error;
  if (err) return <ErrorBox message={err} onRetry={() => { depts.reload(); years.reload(); cfg.reload(); }} />;
  return (
    <>
      <PageHeader title="Settings" subtitle="Departments, academic years and system rules." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Departments data={depts.data} reload={depts.reload} />
        <Years data={years.data} reload={years.reload} />
        <SystemConfig data={cfg.data} reload={cfg.reload} />
      </div>
    </>
  );
}

function Departments({ data, reload }) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  return (
    <section className="card card-pad">
      <h2 className="mb-3 font-semibold">Departments</h2>
      <ul className="mb-4 divide-y divide-ink-100 text-sm">
        {data.map((d) => (
          <li key={d._id} className="flex items-center justify-between py-2"><span><strong>{d.code}</strong> · {d.name}{d.hod && <span className="text-ink-500"> · HOD {d.hod.name}</span>}</span>
            <button className="btn-ghost !p-1.5 text-red-600" aria-label={`Delete ${d.code}`} onClick={() => run(() => metaApi.deleteDepartment(d._id), 'Department deleted', reload)}><Trash2 className="h-4 w-4" /></button></li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={handleSubmit((v) => run(() => metaApi.createDepartment(v), 'Department added', () => { reset(); reload(); }))}>
        <input className="input !w-24" placeholder="Code" {...register('code', { required: true })} aria-label="Department code" />
        <input className="input" placeholder="Department name" {...register('name', { required: true })} aria-label="Department name" />
        <button className="btn-primary" disabled={isSubmitting}>Add</button>
      </form>
    </section>
  );
}

function Years({ data, reload }) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  return (
    <section className="card card-pad">
      <h2 className="mb-3 font-semibold">Academic years</h2>
      <ul className="mb-4 divide-y divide-ink-100 text-sm">
        {data.map((y) => (
          <li key={y._id} className="flex items-center justify-between gap-2 py-2">
            <span><strong>{y.label}</strong> · {fmtDate(y.startDate)} – {fmtDate(y.endDate)}{y.submissionDeadline && <span className="text-ink-500"> · due {fmtDate(y.submissionDeadline)}</span>}</span>
            <span className="flex items-center gap-1">
              {y.isActive ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">Current</span> : <button className="btn-ghost text-xs" onClick={() => run(() => metaApi.updateYear(y._id, { label: y.label, startDate: y.startDate, endDate: y.endDate, isActive: true }), 'Year activated', reload)}>Make current</button>}
              <button className="btn-ghost !p-1.5 text-red-600" aria-label={`Delete ${y.label}`} onClick={() => run(() => metaApi.deleteYear(y._id), 'Academic year deleted', reload)}><Trash2 className="h-4 w-4" /></button>
            </span>
          </li>
        ))}
      </ul>
      <form className="grid grid-cols-2 gap-2" onSubmit={handleSubmit((v) => run(() => metaApi.createYear({ ...v, isActive: !!v.isActive, submissionDeadline: v.submissionDeadline || undefined }), 'Academic year added', () => { reset(); reload(); }))}>
        <input className="input" placeholder="2027-28" {...register('label', { required: true })} aria-label="Label" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('isActive')} />Make current</label>
        <Field label="Starts"><input className="input" type="date" {...register('startDate', { required: true })} /></Field>
        <Field label="Ends"><input className="input" type="date" {...register('endDate', { required: true })} /></Field>
        <Field label="Default deadline"><input className="input" type="date" {...register('submissionDeadline')} /></Field>
        <div className="flex items-end"><button className="btn-primary w-full" disabled={isSubmitting}>Add year</button></div>
      </form>
    </section>
  );
}

function SystemConfig({ data, reload }) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({ defaultValues: data });
  useEffect(() => reset(data), [data, reset]);
  const exts = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'zip'];
  return (
    <section className="card card-pad lg:col-span-2">
      <h2 className="mb-3 font-semibold">System rules</h2>
      <form className="grid gap-4 sm:grid-cols-3" onSubmit={handleSubmit((v) => run(() => metaApi.saveConfig({ maxFileSizeMB: +v.maxFileSizeMB, deadlineReminderDays: +v.deadlineReminderDays, emailNotifications: !!v.emailNotifications, allowedExtensions: [].concat(v.allowedExtensions || []) }), 'Settings saved', reload))}>
        <Field label="Max upload size (MB)"><input className="input" type="number" min="1" max="200" {...register('maxFileSizeMB')} /></Field>
        <Field label="Remind before deadline (days)"><input className="input" type="number" min="1" max="30" {...register('deadlineReminderDays')} /></Field>
        <label className="flex items-center gap-2 pt-7 text-sm"><input type="checkbox" {...register('emailNotifications')} />Send email notifications</label>
        <fieldset className="sm:col-span-3"><legend className="label">Allowed file types</legend>
          <div className="flex flex-wrap gap-4 text-sm">{exts.map((e) => <label key={e} className="flex items-center gap-1.5"><input type="checkbox" value={e} {...register('allowedExtensions')} />.{e}</label>)}</div>
        </fieldset>
        <div><button className="btn-primary" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Save settings'}</button></div>
      </form>
    </section>
  );
}
