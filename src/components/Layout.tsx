import { useEffect } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { BadgeCheck, Bell, Gift, Settings } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useRoleNotifications } from '../store/derived';
import { Wordmark } from './ui';
import { ROLES, ROLE_ORDER } from './roles';
import type { Role } from '../lib/types';

const DAY = 24 * 3600_000;

export function RoleSwitch({ className = '' }: { className?: string }) {
  const role = useApp((s) => s.role);
  const setRole = useApp((s) => s.setRole);
  const nav = useNavigate();
  return (
    <select
      aria-label="Ganti peran"
      value={role}
      onChange={(e) => {
        setRole(e.target.value as Role);
        nav('/app');
      }}
      className={`min-h-10 max-w-[11rem] truncate rounded-xl border border-brand-200 bg-brand-50 px-2 text-xs font-bold text-brand-700 outline-none focus:ring-2 focus:ring-brand-200 ${className}`}
    >
      {ROLE_ORDER.map((r) => (
        <option key={r} value={r}>
          {ROLES[r].label}
        </option>
      ))}
    </select>
  );
}

function RoleStrip() {
  const role = useApp((s) => s.role);
  const trialEndsAt = useApp((s) => s.aggregator.trialEndsAt);
  const now = useApp((s) => s.sim.now);
  if (role === 'aggregator') {
    const days = Math.max(0, Math.ceil((trialEndsAt - now) / DAY));
    return (
      <Link to="/app/harga" className="flex items-center justify-center gap-1.5 bg-accent-500 px-4 py-1.5 text-xs font-bold text-slate-900">
        <Gift size={14} aria-hidden /> Uji coba gratis — sisa {days} hari
      </Link>
    );
  }
  if (role === 'collector') {
    return (
      <div className="flex items-center justify-center gap-1.5 bg-ok-50 px-4 py-1.5 text-xs font-bold text-ok-800">
        <BadgeCheck size={14} aria-hidden /> Mitra terverifikasi PT Daur Oli Nusantara (Demo) · gratis
      </div>
    );
  }
  return null;
}

export function Layout() {
  const role = useApp((s) => s.role);
  const unread = useRoleNotifications().filter((n) => !n.read).length;
  const loc = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  const tabs = ROLES[role].tabs;

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col bg-page">
      <div className="no-print bg-brand-900 px-4 py-1 text-center text-[11px] font-medium text-brand-50">Prototype — data disimulasikan</div>
      <header className="no-print sticky top-0 z-[500] border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex items-center gap-1.5 px-3 py-2">
          <Link to="/" className="mr-auto flex items-center" aria-label="Kembali ke halaman pembuka">
            <Wordmark className="text-xl" />
          </Link>
          <RoleSwitch />
          <Link to="/app/notifikasi" className="btn-ghost relative px-2" aria-label={`Notifikasi, ${unread} belum dibaca`}>
            <Bell size={20} />
            {unread > 0 && (
              <span className="absolute right-0.5 top-1 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
          <Link to="/app/pengaturan" className="btn-ghost px-2" aria-label="Pengaturan">
            <Settings size={20} />
          </Link>
        </div>
        <RoleStrip />
      </header>

      <main className="flex-1 px-4 pb-28 pt-4">
        <Outlet />
      </main>

      <nav className="no-print pb-safe fixed bottom-0 left-1/2 z-[500] w-full max-w-2xl -translate-x-1/2 border-t border-slate-200 bg-white" aria-label="Navigasi utama">
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
          {tabs.map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${isActive ? 'text-brand-700' : 'text-slate-500'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`rounded-full px-3 py-0.5 ${isActive ? 'bg-accent-100' : ''}`}>
                      <Icon size={20} aria-hidden />
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
