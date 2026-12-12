import { useState } from 'react';
import toast from 'react-hot-toast';
import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import useFetch from '../../hooks/useFetch';
import { downloadFile, metaApi, reportApi } from '../../services/endpoints';
import { errMsg } from '../../services/api';
import { ErrorBox, PageHeader, PageLoader, StatCard } from '../../components/ui';
import { STATUS_META } from '../../utils/format';

export default function Reports() {
  const { user } = useAuth();
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const depts = useFetch(metaApi.departments, []);
  const years = useFetch(metaApi.years, []);
  const params = { department: department || undefined, academicYear: year || undefined };
  const { data, loading, error, reload } = useFetch(() => reportApi.department(params), [department, year]);
  const exportCsv = () => downloadFile('/reports/department', 'department-report.csv', { ...params, format: 'csv' }).catch((e) => toast.error(errMsg(e)));
  const t = data?.totals;

  return (
    <>
      <PageHeader title="Reports" subtitle={user.role === 'HOD' ? 'Your department’s submissions.' : 'Filter by department and academic year.'} actions={<button className="btn-secondary" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</button>} />
      <div className="mb-4 flex flex-wrap gap-3">
        {user.role === 'ADMIN' && <select className="input !w-auto" value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department"><option value="">All departments</option>{depts.data?.map((d) => <option key={d._id} value={d._id}>{d.code}</option>)}</select>}
        <select className="input !w-auto" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Academic year"><option value="">All years</option>{years.data?.map((y) => <option key={y._id} value={y._id}>{y.label}</option>)}</select>
      </div>
      {loading ? <PageLoader /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Projects" value={t.total} hint={`${t.inProgress} in progress`} />
            <StatCard label="Completed" value={t.completed} tone="text-emerald-700" hint={`${t.rejected} rejected`} />
            <StatCard label="Overdue" value={t.overdue} tone={t.overdue ? 'text-red-600' : undefined} />
            <StatCard label="Avg score / similarity" value={`${t.avgScore ?? '—'} / ${t.avgSimilarity !== null ? `${t.avgSimilarity}%` : '—'}`} />
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="card card-pad"><h2 className="mb-3 text-sm font-semibold text-ink-700">By status</h2><div className="h-64"><ResponsiveContainer><BarChart data={data.byStatus.map((s) => ({ name: STATUS_META[s.status]?.label || s.status, count: s.count }))} layout="vertical" margin={{ left: 40 }}><CartesianGrid horizontal={false} stroke="#e8ecf3" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="count" fill="#2447d6" radius={[0, 3, 3, 0]} /></BarChart></ResponsiveContainer></div></div>
            <div className="card card-pad"><h2 className="mb-3 text-sm font-semibold text-ink-700">Workload by guide</h2><div className="h-64"><ResponsiveContainer><BarChart data={data.byGuide}><CartesianGrid vertical={false} stroke="#e8ecf3" /><XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} /><Tooltip /><Legend /><Bar dataKey="total" name="Assigned" fill="#2447d6" radius={[3, 3, 0, 0]} /><Bar dataKey="completed" name="Completed" fill="#0f9d8a" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
          </div>
          {user.role === 'ADMIN' && !department && data.byDepartment.length > 0 && (
            <div className="card card-pad mt-4"><h2 className="mb-3 text-sm font-semibold text-ink-700">By department</h2><div className="h-56"><ResponsiveContainer><BarChart data={data.byDepartment}><CartesianGrid vertical={false} stroke="#e8ecf3" /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Legend /><Bar dataKey="total" name="Projects" fill="#2447d6" radius={[3, 3, 0, 0]} /><Bar dataKey="completed" name="Completed" fill="#0f9d8a" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
          )}
        </>
      )}
    </>
  );
}
