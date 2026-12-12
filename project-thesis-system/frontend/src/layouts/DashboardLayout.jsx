import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BarChart3, FilePlus2, FolderKanban, GraduationCap, History, LayoutDashboard, LogOut, Menu, Settings, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notificationApi } from '../services/endpoints';
import { ROLE_LABEL } from '../utils/format';

const NAV = {
  STUDENT: [['/student', 'Dashboard', LayoutDashboard], ['/projects', 'My projects', FolderKanban], ['/student/projects/new', 'New project', FilePlus2]],
  GUIDE: [['/guide', 'Dashboard', LayoutDashboard], ['/projects', 'Assigned projects', FolderKanban]],
  HOD: [['/hod', 'Dashboard', LayoutDashboard], ['/projects', 'Projects', FolderKanban], ['/hod/users', 'Students & guides', Users], ['/hod/reports', 'Reports', BarChart3]],
  ADMIN: [['/admin', 'Dashboard', LayoutDashboard], ['/projects', 'All projects', FolderKanban], ['/admin/users', 'Users', Users], ['/hod/reports', 'Reports', BarChart3], ['/admin/settings', 'Settings', Settings], ['/admin/audit', 'Audit log', History]],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    let alive = true;
    const load = () => notificationApi.list({ limit: 1 }).then((r) => alive && setUnread(r.meta.unread)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => { alive = false; clearInterval(t); };
  }, [loc.pathname]);

  const links = NAV[user.role] || [];
  const sidebar = (
    <nav className="flex h-full flex-col bg-ink-900 text-ink-200" aria-label="Main">
      <div className="flex items-center gap-2 px-5 py-5 text-white">
        <GraduationCap className="h-6 w-6 text-brand-500" aria-hidden />
        <span className="font-semibold leading-tight">Project &amp; Thesis<br /><span className="text-xs font-normal text-ink-300">Submission System</span></span>
      </div>
      <ul className="flex-1 space-y-0.5 px-3">
        {links.map(([to, label, Icon]) => (
          <li key={to}>
            <NavLink to={to} end className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-white/10 font-medium text-white' : 'hover:bg-white/5'}`}>
              <Icon className="h-4 w-4" aria-hidden />{label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="border-t border-white/10 p-4">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <p className="text-xs text-ink-300">{ROLE_LABEL[user.role]}{user.department?.code ? ` · ${user.department.code}` : ''}</p>
        <button className="mt-3 flex items-center gap-2 text-sm text-ink-300 hover:text-white" onClick={async () => { await logout(); nav('/login'); }}><LogOut className="h-4 w-4" />Sign out</button>
      </div>
    </nav>
  );

  return (
    <div className="flex h-full">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64"><button className="absolute right-2 top-3 z-10 text-white" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-ink-200 bg-white px-4 lg:justify-end">
          <button className="btn-ghost lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <NavLink to="/notifications" className="btn-ghost relative" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-red-600 px-1 text-center text-[11px] font-semibold text-white">{unread > 99 ? '99+' : unread}</span>}
          </NavLink>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8"><div className="mx-auto max-w-6xl"><Outlet /></div></main>
      </div>
    </div>
  );
}
