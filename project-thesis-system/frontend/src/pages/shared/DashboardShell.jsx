import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ErrorBox, PageHeader, PageLoader, ProgressBar, StatCard, StatusBadge } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { reportApi } from '../../services/endpoints';
import { STATUS_META, fmtDate } from '../../utils/format';

const COLORS = ['#2447d6', '#0f9d8a', '#e0a400', '#8b5cf6', '#e5603b', '#5a6a85', '#2b8fd6', '#a3a847'];

function ChartCard({ title, children, empty }) {
  return (
    <div className="card card-pad">
      <h2 className="mb-3 text-sm font-semibold text-ink-700">{title}</h2>
      <div className="h-60">{empty ? <p className="flex h-full items-center justify-center text-sm text-ink-400">No data yet</p> : children}</div>
    </div>
  );
}

/** Shared dashboard frame. `cards(summary)` returns StatCard props; `charts` picks which charts to show. */
export default function DashboardShell({ title, subtitle, actions, cards, charts = ['status', 'month'], children }) {
  const { data: s, loading, error, reload } = useFetch(reportApi.summary, []);
  const nav = useNavigate();
  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const statusData = s.byStatus.map((x) => ({ name: STATUS_META[x.status]?.label || x.status, count: x.count }));
  const chart = {
    status: (
      <ChartCard key="status" title="Projects by status" empty={!statusData.length}>
        <ResponsiveContainer><BarChart data={statusData} layout="vertical" margin={{ left: 40 }}><CartesianGrid horizontal={false} stroke="#e8ecf3" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="count" fill="#2447d6" radius={[0, 3, 3, 0]} /></BarChart></ResponsiveContainer>
      </ChartCard>
    ),
    month: (
      <ChartCard key="month" title="Projects created per month" empty={!s.byMonth.length}>
        <ResponsiveContainer><BarChart data={s.byMonth}><CartesianGrid vertical={false} stroke="#e8ecf3" /><XAxis dataKey="month" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#0f9d8a" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer>
      </ChartCard>
    ),
    department: (
      <ChartCard key="department" title="Projects by department" empty={!s.byDepartment.length}>
        <ResponsiveContainer><PieChart><Pie data={s.byDepartment} dataKey="count" nameKey="name" outerRadius={85} label={(e) => e.name}>{s.byDepartment.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
      </ChartCard>
    ),
    domain: (
      <ChartCard key="domain" title="Top domains" empty={!s.byDomain.length}>
        <ResponsiveContainer><PieChart><Pie data={s.byDomain} dataKey="count" nameKey="name" innerRadius={45} outerRadius={85}>{s.byDomain.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
      </ChartCard>
    ),
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards(s).map((c) => <StatCard key={c.label} {...c} />)}</div>
      {children?.(s)}
      {charts.length > 0 && <div className="mt-6 grid gap-4 lg:grid-cols-2">{charts.map((k) => chart[k])}</div>}
      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-200 px-5 py-3"><h2 className="font-semibold">Recent activity</h2><Link to="/projects" className="text-sm font-medium text-brand-600 hover:underline">View all projects</Link></div>
        {s.recent.length === 0 ? <p className="px-5 py-8 text-center text-sm text-ink-500">No projects yet.</p> : (
          <ul className="divide-y divide-ink-100">
            {s.recent.map((p) => (
              <li key={p._id} className="grid cursor-pointer gap-2 px-5 py-3 hover:bg-ink-50 sm:grid-cols-[1fr_auto_140px] sm:items-center" onClick={() => nav(`/projects/${p._id}`)}>
                <div className="min-w-0"><p className="truncate font-medium">{p.title}</p><p className="text-xs text-ink-500">{p.studentUser?.name} · updated {fmtDate(p.updatedAt)}</p></div>
                <StatusBadge status={p.status} /><ProgressBar value={p.progressPercent} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
