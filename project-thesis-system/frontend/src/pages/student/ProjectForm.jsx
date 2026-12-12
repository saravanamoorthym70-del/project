import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { projectApi } from '../../services/endpoints';
import { errMsg } from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { ErrorBox, Field, PageHeader, PageLoader, Spinner } from '../../components/ui';

const DOMAINS = ['Machine Learning', 'Web Development', 'Mobile Apps', 'IoT & Embedded', 'Cybersecurity', 'Data Science', 'Cloud Computing', 'Networks', 'Other'];

export default function ProjectForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const editing = Boolean(id);
  const existing = useFetch(() => (editing ? projectApi.get(id) : Promise.resolve(null)), [id]);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { type: 'PROJECT' } });

  useEffect(() => { if (existing.data) reset(existing.data.project); }, [existing.data, reset]);
  if (existing.loading) return <PageLoader />;
  if (existing.error) return <ErrorBox message={existing.error} />;

  const onSubmit = async (v) => {
    try {
      const body = { title: v.title, abstract: v.abstract, domain: v.domain, description: v.description || '', type: v.type };
      const p = editing ? await projectApi.update(id, body) : await projectApi.create(body);
      toast.success(editing ? 'Changes saved' : 'Project created. Upload your proposal next.');
      nav(`/projects/${p._id}`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <>
      <PageHeader title={editing ? 'Edit project' : 'Register a project'} subtitle="Describe what you plan to build or research. You can upload documents on the next screen." />
      <form onSubmit={handleSubmit(onSubmit)} className="card card-pad max-w-3xl space-y-5" noValidate>
        <Field label="Title" error={errors.title?.message}>
          <input className="input" {...register('title', { required: 'Enter a title', minLength: { value: 5, message: 'At least 5 characters' }, maxLength: { value: 200, message: 'At most 200 characters' } })} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Type"><select className="input" {...register('type')}><option value="PROJECT">Project</option><option value="THESIS">Thesis</option><option value="PAPER">Research paper</option></select></Field>
          <Field label="Domain" error={errors.domain?.message}>
            <input className="input" list="domains" {...register('domain', { required: 'Choose or enter a domain' })} />
            <datalist id="domains">{DOMAINS.map((d) => <option key={d} value={d} />)}</datalist>
          </Field>
        </div>
        <Field label="Abstract" error={errors.abstract?.message} hint="30–3000 characters">
          <textarea className="input" rows={5} {...register('abstract', { required: 'Enter an abstract', minLength: { value: 30, message: 'At least 30 characters' }, maxLength: { value: 3000, message: 'At most 3000 characters' } })} />
        </Field>
        <Field label="Description (optional)" error={errors.description?.message}>
          <textarea className="input" rows={6} {...register('description', { maxLength: { value: 10000, message: 'At most 10000 characters' } })} />
        </Field>
        <div className="flex gap-2">
          <button className="btn-primary" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : editing ? 'Save changes' : 'Create project'}</button>
          <button type="button" className="btn-secondary" onClick={() => nav(-1)}>Cancel</button>
        </div>
      </form>
    </>
  );
}
