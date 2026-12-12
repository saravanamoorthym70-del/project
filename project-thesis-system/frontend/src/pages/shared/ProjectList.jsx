import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import { projectApi } from '../../services/endpoints';
import { DataTable, EmptyState, ErrorBox, PageHeader, ProgressBar, StatusBadge } from '../../components/ui';
import { STATUS_OPTIONS, fmtDate, isOverdue } from '../../utils/format';

export default function ProjectList() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [search, setSearch] = useState(sp.get('search') || '');
  const [page, setPage] = useState(1);
  const status = sp.get('status') || '';
  const unassigned = sp.get('unassigned') === 'true';
  const overdue = sp.get('overdue') === 'true';
  const q = useDebounce(search);
  useEffect(() => setPage(1), [q, status, unassigned, overdue]);

  const { data, loading, error, reload } = useFetch(
    () => projectApi.list({ page, limit: 10, search: q || undefined, status: status || undefined, unassigned: unassigned || undefined, overdue: overdue || undefined, sort: '-updatedAt' }),
    [page, q, status, unassigned, overdue]
  );
  const setParam = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };
  const isStaff = user.role !== 'STUDENT';

  const columns = [
    { header: 'Project', render: (p) => <div className="max-w-xs"><p className="truncate font-medium">{p.title}</p><p className="text-xs text-ink-500">{p.domain} · {p.type}</p></div> },
    ...(isStaff ? [{ header: 'Student', render: (p) => <div><p>{p.studentUser?.name}</p><p className="text-xs text-ink-500">{p.student?.rollNumber}</p></div> }] : []),
    ...(user.role !== 'GUIDE' ? [{ header: 'Guide', render: (p) => p.guide?.name || <span className="text-ink-400">Not assigned</span> }] : []),
    ...(user.role === 'ADMIN' ? [{ header: 'Dept', render: (p) => p.department?.code }] : []),
    { header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    { header: 'Progress', className: 'w-36', render: (p) => <ProgressBar value={p.progressPercent} /> },
    { header: 'Deadline', render: (p) => <span className={isOverdue(p) ? 'font-medium text-red-600' : ''}>{fmtDate(p.deadline)}{isOverdue(p) && ' (overdue)'}</span> },
  ];

  return (
    <>
      <PageHeader title={user.role === 'STUDENT' ? 'My projects' : 'Projects'} subtitle="Search and filter submissions." actions={user.role === 'STUDENT' && <Link to="/student/projects/new" className="btn-primary"><Plus className="h-4 w-4" />New project</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-400" aria-hidden />
          <input className="input pl-9" placeholder="Search title, domain or abstract" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search projects" />
        </div>
        <select className="input !w-auto" value={status} onChange={(e) => setParam('status', e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {['HOD', 'ADMIN'].includes(user.role) && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={unassigned} onChange={(e) => setParam('unassigned', e.target.checked ? 'true' : '')} />No guide</label>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={overdue} onChange={(e) => setParam('overdue', e.target.checked ? 'true' : '')} />Overdue</label>
      </div>
      {error ? <ErrorBox message={error} onRetry={reload} /> : (
        <DataTable columns={columns} rows={data?.data} meta={data?.meta} loading={loading} onPage={setPage} onRowClick={(p) => nav(`/projects/${p._id}`)}
          empty={<EmptyState title="No projects found" hint={user.role === 'STUDENT' ? 'Start by registering your project.' : 'Try clearing the filters.'} />} />
      )}
    </>
  );
}
