import { Clock, FolderKanban, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import DashboardShell from '../shared/DashboardShell';

export default function AdminDashboard() {
  return (
    <DashboardShell
      title="System overview"
      subtitle="Everything across all departments."
      actions={<><Link to="/admin/users" className="btn-secondary">Manage users</Link><Link to="/admin/settings" className="btn-primary">Settings</Link></>}
      charts={['status', 'department', 'month', 'domain']}
      cards={(s) => [
        { label: 'All projects', value: s.total, icon: FolderKanban },
        { label: 'Users', value: Object.values(s.users).reduce((a, b) => a + b, 0), icon: Users, hint: `${s.users.STUDENT || 0} students · ${s.users.GUIDE || 0} guides · ${s.users.HOD || 0} HODs` },
        { label: 'Completed', value: s.completed, icon: ShieldCheck, tone: 'text-emerald-700' },
        { label: 'Overdue', value: s.overdue, icon: Clock, tone: s.overdue ? 'text-red-600' : undefined },
      ]}
    />
  );
}
