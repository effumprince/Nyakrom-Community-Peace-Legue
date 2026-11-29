import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu,  X, Home, Flame, Calendar, Ticket, Trophy, Users, Hash } from 'lucide-react';
import { ConfigBanner } from '@/components/common/EmptyState';
import { useAuth } from '@/contexts/AuthContext';

const links = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/live', label: 'Live', icon: Flame },
  { to: '/fixtures', label: 'Fixtures', icon: Calendar },
  { to: '/results', label: 'Results', icon: Ticket },
  { to: '/standings', label: 'Table', icon: Trophy },
  { to: '/teams', label: 'Teams', icon: Users },
  { to: '/players', label: 'Players', icon: Users },
  { to: '/scorers', label: 'Scorers', icon: Hash },
];

const mobileTabItems = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/live', label: 'Live', icon: Flame },
  { to: '/standings', label: 'Table', icon: Trophy },
  { to: '/teams', label: 'Teams', icon: Users },
];

export function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { configured } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-ink-950">
      {!configured ? <ConfigBanner /> : null}
      <header className="sticky top-0 z-40 border-b border-line bg-ink-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            {/* <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-live/15 text-live">
              <Radio size={18} />
            </span> */}
            <div>
              <div className="font-display text-lg uppercase leading-none tracking-wide">AGONA NYAKROM</div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Community Peace League</div>
            </div>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-ink-700 text-white' : 'text-slate-300 hover:bg-ink-800'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <button className="lg:hidden" onClick={() => setOpen((v) => !v)} type="button" aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open ? (
          <div className="border-t border-line px-4 py-3 lg:hidden">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-3 text-sm text-slate-200 flex items-center gap-2"
              >
                <link.icon size={16} strokeWidth={2} />
                {link.label}
              </NavLink>
            ))}
          </div>
        ) : null}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-line px-4 py-8 text-center text-xs text-slate-500 lg:hidden">
        Community Peace League · Live scores and competition records
      </footer>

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
  );
}
