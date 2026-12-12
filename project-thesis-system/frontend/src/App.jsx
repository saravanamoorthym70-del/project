import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import { PageLoader } from './components/ui';
import { HOME } from './utils/format';
import Login from './pages/Login';
import Register from './pages/Register';
import ProjectList from './pages/shared/ProjectList';
import ProjectDetail from './pages/shared/ProjectDetail';
import Notifications from './pages/shared/Notifications';
import StudentDashboard from './pages/student/Dashboard';
import ProjectForm from './pages/student/ProjectForm';
import GuideDashboard from './pages/guide/Dashboard';
import HodDashboard from './pages/hod/Dashboard';
import Reports from './pages/hod/Reports';
import AdminDashboard from './pages/admin/Dashboard';
import Users from './pages/admin/Users';
import Settings from './pages/admin/Settings';
import AuditLogs from './pages/admin/AuditLogs';

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  return <Navigate to={user ? HOME[user.role] : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/projects" element={<ProjectList />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/notifications" element={<Notifications />} />

          <Route element={<ProtectedRoute roles={['STUDENT']} />}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/projects/new" element={<ProjectForm />} />
            <Route path="/student/projects/:id/edit" element={<ProjectForm />} />
          </Route>
          <Route element={<ProtectedRoute roles={['GUIDE']} />}>
            <Route path="/guide" element={<GuideDashboard />} />
          </Route>
          <Route element={<ProtectedRoute roles={['HOD']} />}>
            <Route path="/hod" element={<HodDashboard />} />
            <Route path="/hod/users" element={<Users />} />
          </Route>
          <Route element={<ProtectedRoute roles={['HOD', 'ADMIN']} />}>
            <Route path="/hod/reports" element={<Reports />} />
          </Route>
          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<Users />} />
            <Route path="/admin/settings" element={<Settings />} />
            <Route path="/admin/audit" element={<AuditLogs />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Home />} />
    </Routes>
  );
}
