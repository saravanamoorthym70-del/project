import { AlertCircle, CheckCircle2, Clock, FolderKanban } from 'lucide-react';
import { Link } from 'react-router-dom';
import DashboardShell from '../shared/DashboardShell';
import { useAuth } from '../../context/AuthContext';

export default function GuideDashboard() {
  const { user } = useAuth();
  return (
    <DashboardShell
      title={`Welcome, ${user.name}`}
      subtitle="Review your assigned students’ submissions and give feedback."
      actions={<Link to="/projects?status=PROPOSAL_SUBMITTED" className="btn-secondary">Proposals waiting</Link>}
      charts={['status', 'domain']}
      cards={(s) => [
        { label: 'Assigned projects', value: s.total, icon: FolderKanban },
        { label: 'Awaiting your review', value: s.actionRequired, icon: AlertCircle, tone: s.actionRequired ? 'text-orange-600' : undefined },
        { label: 'Overdue', value: s.overdue, icon: Clock, tone: s.overdue ? 'text-red-600' : undefined },
        { label: 'Completed', value: s.completed, icon: CheckCircle2, tone: 'text-emerald-700' },
      ]}
    />
  );
}
