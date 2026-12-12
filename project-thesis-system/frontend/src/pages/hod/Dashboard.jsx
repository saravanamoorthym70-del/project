import { AlertCircle, CheckCircle2, Clock, FolderKanban, UserX } from 'lucide-react';
import { Link } from 'react-router-dom';
import DashboardShell from '../shared/DashboardShell';

export default function HodDashboard() {
  return (
    <DashboardShell
      title="Department overview"
      subtitle="Assign guides, monitor progress and give final approvals."
      actions={<><Link to="/projects?unassigned=true" className="btn-secondary">Assign guides</Link><Link to="/hod/reports" className="btn-primary">Reports</Link></>}
      charts={['status', 'month', 'domain']}
      cards={(s) => [
        { label: 'Department projects', value: s.total, icon: FolderKanban },
        { label: 'Awaiting final approval', value: s.actionRequired, icon: AlertCircle, tone: s.actionRequired ? 'text-orange-600' : undefined },
        { label: 'No guide assigned', value: s.unassigned, icon: UserX, tone: s.unassigned ? 'text-red-600' : undefined },
        { label: 'Completed', value: s.completed, icon: CheckCircle2, tone: 'text-emerald-700', hint: s.overdue ? `${s.overdue} overdue` : undefined },
      ]}
    >
      {(s) => s.avgScore !== null && <p className="mt-4 text-sm text-ink-600"><Clock className="mr-1 inline h-4 w-4" />Average evaluation score <strong>{s.avgScore}</strong>/100{s.avgSimilarity !== null && <> · average similarity <strong>{s.avgSimilarity}%</strong></>}</p>}
    </DashboardShell>
  );
}
