import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, FilePlus2, FolderKanban, Gauge } from 'lucide-react';
import DashboardShell from '../shared/DashboardShell';
import { useAuth } from '../../context/AuthContext';

export default function StudentDashboard() {
  const { user, student } = useAuth();
  return (
    <DashboardShell
      title={`Welcome, ${user.name.split(' ')[0]}`}
      subtitle={student ? `${student.rollNumber} · Semester ${student.semester ?? '—'} · ${student.academicYear?.label || ''}` : undefined}
      actions={<Link to="/student/projects/new" className="btn-primary"><FilePlus2 className="h-4 w-4" />New project</Link>}
      charts={[]}
      cards={(s) => [
        { label: 'My projects', value: s.total, icon: FolderKanban },
        { label: 'Needs your action', value: s.actionRequired, icon: AlertCircle, tone: s.actionRequired ? 'text-orange-600' : undefined, hint: 'Draft, changes requested or thesis due' },
        { label: 'Latest progress', value: s.recent[0] ? `${s.recent[0].progressPercent}%` : '—', icon: Gauge },
        { label: 'Completed', value: s.completed, icon: CheckCircle2, tone: 'text-emerald-700' },
      ]}
    />
  );
}
