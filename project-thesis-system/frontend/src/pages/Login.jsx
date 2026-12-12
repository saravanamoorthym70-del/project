import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import { Field, PageLoader, Spinner } from '../components/ui';
import { HOME } from '../utils/format';

export default function Login() {
  const { user, loading, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  if (loading) return <PageLoader />;
  if (user) return <Navigate to={HOME[user.role]} replace />;

  const onSubmit = async (v) => {
    try {
      const u = await login(v);
      nav(loc.state?.from?.pathname || HOME[u.role], { replace: true });
    } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-ink-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2"><GraduationCap className="h-7 w-7 text-brand-500" /><span className="font-semibold">Project &amp; Thesis Submission System</span></div>
        <div>
          <h2 className="max-w-md text-3xl font-semibold leading-snug">From proposal to final approval, every step on record.</h2>
          <p className="mt-4 max-w-md text-ink-300">Submit documents, track guide feedback and follow your project through HOD approval, with a full history of every status change.</p>
        </div>
        <p className="text-xs text-ink-400">Students, guides, heads of department and administrators sign in here.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-4" noValidate>
          <h1 className="text-2xl font-semibold">Sign in</h1>
          <Field label="Email" error={errors.email?.message}>
            <input className="input" type="email" autoComplete="username" {...register('email', { required: 'Enter your email' })} />
          </Field>
          <Field label="Password" error={errors.password?.message}>
            <input className="input" type="password" autoComplete="current-password" {...register('password', { required: 'Enter your password' })} />
          </Field>
          <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Sign in'}</button>
          <p className="text-center text-sm text-ink-500">New student? <Link to="/register" className="font-medium text-brand-600 hover:underline">Create an account</Link></p>
        </form>
      </div>
    </div>
  );
}
