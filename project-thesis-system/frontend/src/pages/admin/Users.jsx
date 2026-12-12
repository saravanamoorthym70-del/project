import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import { metaApi, userApi } from '../../services/endpoints';
import { errMsg } from '../../services/api';
import { DataTable, ErrorBox, Field, Modal, PageHeader, Spinner } from '../../components/ui';
import { ROLE_LABEL, fmtDate } from '../../utils/format';

export default function Users() {
  const { user: me } = useAuth();
  const isAdmin = me.role === 'ADMIN';
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const q = useDebounce(search);
  useEffect(() => setPage(1), [q, role]);
  const { data, loading, error, reload } = useFetch(() => userApi.list({ page, limit: 10, role: role || undefined, search: q || undefined }), [page, role, q]);

  const toggle = async (u) => {
    try { await userApi.update(u._id, { isActive: !u.isActive }); toast.success(u.isActive ? 'Account deactivated' : 'Account activated'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  const columns = [
    { header: 'Name', render: (u) => <div><p className="font-medium">{u.name}</p><p className="text-xs text-ink-500">{u.email}</p></div> },
    { header: 'Role', render: (u) => ROLE_LABEL[u.role] },
    { header: 'Department', render: (u) => u.department?.code || '—' },
    { header: 'Roll no.', render: (u) => u.student?.rollNumber || '—' },
    { header: 'Last sign-in', render: (u) => fmtDate(u.lastLogin) },
    { header: 'Status', render: (u) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-ink-200 text-ink-700'}`}>{u.isActive ? 'Active' : 'Inactive'}</span> },
    { header: '', render: (u) => u._id !== me._id && <button className="btn-ghost text-sm" onClick={() => toggle(u)}>{u.isActive ? 'Deactivate' : 'Activate'}</button> },
  ];
  return (
    <>
      <PageHeader title={isAdmin ? 'Users' : 'Students & guides'} subtitle={isAdmin ? 'Manage every account in the system.' : 'Manage accounts in your department.'} actions={<button className="btn-primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add user</button>} />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm"><Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-400" /><input className="input pl-9" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" /></div>
        <select className="input !w-auto" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
          <option value="">All roles</option>{(isAdmin ? ['STUDENT', 'GUIDE', 'HOD', 'ADMIN'] : ['STUDENT', 'GUIDE']).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
      </div>
      {error ? <ErrorBox message={error} onRetry={reload} /> : <DataTable columns={columns} rows={data?.data} meta={data?.meta} loading={loading} onPage={setPage} />}
      <CreateUser open={open} isAdmin={isAdmin} onClose={() => setOpen(false)} onDone={() => { setOpen(false); reload(); }} />
    </>
  );
}

function CreateUser({ open, isAdmin, onClose, onDone }) {
  const depts = useFetch(metaApi.departments, []);
  const { register, handleSubmit, watch, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { role: 'STUDENT' } });
  const role = watch('role');
  const onSubmit = async (v) => {
    try {
      await userApi.create({ ...v, department: v.department || undefined, semester: v.semester || undefined, rollNumber: role === 'STUDENT' ? v.rollNumber : undefined });
      toast.success('User created'); reset({ role: 'STUDENT' }); onDone();
    } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <Modal open={open} title="Add user" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Role"><select className="input" {...register('role')}>{(isAdmin ? ['STUDENT', 'GUIDE', 'HOD', 'ADMIN'] : ['STUDENT', 'GUIDE']).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
        <Field label="Full name" error={errors.name?.message}><input className="input" {...register('name', { required: 'Enter a name' })} /></Field>
        <Field label="Email" error={errors.email?.message}><input className="input" type="email" {...register('email', { required: 'Enter an email' })} /></Field>
        <Field label="Temporary password" error={errors.password?.message} hint="8+ characters with a letter and a number"><input className="input" type="text" autoComplete="off" {...register('password', { required: 'Enter a password', minLength: { value: 8, message: 'At least 8 characters' }, pattern: { value: /^(?=.*[A-Za-z])(?=.*\d).+$/, message: 'Include a letter and a number' } })} /></Field>
        {isAdmin && role !== 'ADMIN' && (
          <Field label="Department" error={errors.department?.message}><select className="input" {...register('department', { required: 'Select a department' })} defaultValue=""><option value="" disabled>Select…</option>{depts.data?.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></Field>
        )}
        {role === 'STUDENT' && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Roll number" error={errors.rollNumber?.message}><input className="input" {...register('rollNumber', { required: 'Enter a roll number' })} /></Field>
            <Field label="Semester"><input className="input" type="number" min="1" max="12" {...register('semester')} /></Field>
          </div>
        )}
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Create user'}</button></div>
      </form>
    </Modal>
  );
}
