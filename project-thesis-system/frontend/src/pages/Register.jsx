import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { metaApi } from '../services/endpoints';
import useFetch from '../hooks/useFetch';
import { errMsg } from '../services/api';
import { Field, Spinner } from '../components/ui';
import { HOME } from '../utils/format';

export default function Register() {
  const { user, register: signUp } = useAuth();
  const nav = useNavigate();
  const depts = useFetch(metaApi.departments, []);
  const years = useFetch(metaApi.years, []);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  if (user) return <Navigate to={HOME[user.role]} replace />;

  const onSubmit = async (v) => {
    try {
      const u = await signUp({ ...v, academicYear: v.academicYear || undefined, semester: v.semester || undefined });
      nav(HOME[u.role], { replace: true });
    } catch (e) { toast.error(errMsg(e)); }
  };
  const req = (m) => ({ required: m });
  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <form onSubmit={handleSubmit(onSubmit)} className="card card-pad w-full max-w-lg space-y-4" noValidate>
        <div>
          <h1 className="text-2xl font-semibold">Create a student account</h1>
          <p className="mt-1 text-sm text-ink-500">Guides, HODs and administrators are added by the administrator.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={errors.name?.message}><input className="input" {...register('name', { ...req('Enter your name'), minLength: { value: 2, message: 'Too short' } })} /></Field>
          <Field label="Roll number" error={errors.rollNumber?.message}><input className="input" {...register('rollNumber', req('Enter your roll number'))} /></Field>
        </div>
        <Field label="Email" error={errors.email?.message}><input className="input" type="email" autoComplete="username" {...register('email', req('Enter your email'))} /></Field>
        <Field label="Password" error={errors.password?.message} hint="At least 8 characters with a letter and a number">
          <input className="input" type="password" autoComplete="new-password" {...register('password', { ...req('Choose a password'), minLength: { value: 8, message: 'At least 8 characters' }, pattern: { value: /^(?=.*[A-Za-z])(?=.*\d).+$/, message: 'Include a letter and a number' } })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Department" error={errors.department?.message}>
            <select className="input" {...register('department', req('Select your department'))} defaultValue="">
              <option value="" disabled>Select…</option>
              {depts.data?.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </Field>
          <Field label="Academic year">
            <select className="input" {...register('academicYear')} defaultValue="">
              <option value="">Current year</option>
              {years.data?.map((y) => <option key={y._id} value={y._id}>{y.label}{y.isActive ? ' (current)' : ''}</option>)}
            </select>
          </Field>
          <Field label="Semester"><input className="input" type="number" min="1" max="12" {...register('semester')} /></Field>
          <Field label="Phone (optional)" error={errors.phone?.message}><input className="input" {...register('phone', { pattern: { value: /^[0-9+\-\s]{7,15}$/, message: 'Invalid phone' } })} /></Field>
        </div>
        <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Create account'}</button>
        <p className="text-center text-sm text-ink-500">Already registered? <Link to="/login" className="font-medium text-brand-600 hover:underline">Sign in</Link></p>
      </form>
    </div>
  );
}
