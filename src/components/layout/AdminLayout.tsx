import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Shield,
  Trophy,
  Users,
  UserSquare2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const items = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/teams', label: 'Teams', icon: Shield },
  { to: '/admin/players', label: 'Players', icon: Users },
  { to: '/admin/fixtures', label: 'Fixtures', icon: CalendarDays },
  { to: '/admin/matches', label: 'Match control', icon: Radio },
  { to: '/admin/competitions', label: 'Competitions', icon: Trophy },
  { to: '/admin/users', label: 'Users', icon: UserSquare2, superOnly: true },
  { to: '/admin/activity', label: 'Activity', icon: Activity },
];

const mobileTabItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/matches', label: 'Match control', icon: Radio },
  { to: '/admin/fixtures', label: 'Fixtures', icon: CalendarDays },
  { to: '/admin/teams', label: 'Teams', icon: Shield },
];

export function AdminLayout() {
  const { profile, signOut, isSuperAdmin, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const visible = items.filter((item) => {
    if (item.superOnly) return isSuperAdmin;
    if (!isAdmin && ['/admin/teams', '/admin/players', '/admin/fixtures', '/admin/competitions'].includes(item.to)) {
      return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-ink-950 lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-line bg-ink-900 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-4">
          <Link to="/admin" className="font-display text-lg uppercase tracking-wide">
            CPL Admin
          </Link>
          <button className="lg:hidden" onClick={() => setOpen((v) => !v)} type="button" aria-label="Menu">
            <Menu size={18} />
          </button>
        </div>
        <nav className={`${open ? 'block' : 'hidden'} px-3 pb-4 lg:block`}>
          {visible.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `mb-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${isActive ? 'bg-ink-700 text-white' : 'text-slate-300 hover:bg-ink-800'}`
              }
            >
              <item.icon size={16} />
              {item.label}
            </NavLink>
          ))}
          <Link to="/" className="mt-4 block rounded-lg px-3 py-2 text-sm text-accent">
            View public site
          </Link>
        </nav>
      </aside>
      <div className="flex flex-col h-full">
        <header className="flex items-center justify-between border-b border-line px-4 py-3 shrink-0">
          <div>
            <p className="text-sm font-semibold">{profile?.full_name || profile?.email}</p>
            <p className="text-xs uppercase tracking-wide text-slate-400">{profile?.role}</p>
          </div>
          <button className="inline-flex items-center gap-2 text-sm text-slate-300" onClick={() => void signOut()} type="button">
            <LogOut size={16} />
            Logout
          </button>
        </header>
        <div className="p-4 lg:p-6 flex-1 overflow-auto">
          <Outlet />
        </div>
        {/* Mobile bottom tab bar */}
        <nav className="fixed bottom-0 left-0 right-0 bg-ink-900 border-t border-line px-3 py-2 flex items-center justify-around gap-4 lg:hidden z-50">
          {mobileTabItems.map((item) => {
            const isActive = location.pathname === item.to || (item.end && location.pathname === item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-1 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                  isActive ? 'bg-ink-700 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-ink-800'
                }`}
              >
                <item.icon size={20} strokeWidth={2} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
