import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlarmClock, BellOff, BellRing, Droplets, ShieldAlert, Trash2, WifiOff } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useRoleNotifications } from '../store/derived';
import { notificationSupported, requestNotificationPermission } from '../store/notify';
import { fmtRelative } from '../lib/format';
import type { NotifKind } from '../lib/types';

const KIND: Record<NotifKind, { label: string; Icon: typeof BellRing; cls: string }> = {
  full: { label: 'Drum penuh', Icon: Droplets, cls: 'bg-red-50 text-red-700' },
  request: { label: 'Minta jemput', Icon: BellRing, cls: 'bg-accent-100 text-accent-700' },
  leak: { label: 'Potensi kebocoran', Icon: ShieldAlert, cls: 'bg-red-600 text-white' },
  b3: { label: 'Laporan B3', Icon: AlarmClock, cls: 'bg-brand-50 text-brand-700' },
  offline: { label: 'Sensor offline', Icon: WifiOff, cls: 'bg-slate-100 text-slate-700' },
};

export function BrowserNotifToggle() {
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(notificationSupported() ? Notification.permission : 'unsupported');
  if (perm === 'granted')
    return (
      <p className="flex items-center gap-2 text-sm text-ok-800">
        <BellRing size={16} /> Notifikasi browser aktif.
      </p>
    );
  if (perm === 'unsupported') return <p className="text-sm text-slate-600">Browser ini tidak mendukung notifikasi — notifikasi tetap tampil di dalam app.</p>;
  if (perm === 'denied') return <p className="text-sm text-slate-600">Notifikasi browser ditolak. Notifikasi tetap tampil di dalam app.</p>;
  return (
    <button className="btn-secondary w-full" onClick={async () => setPerm(await requestNotificationPermission())}>
      <BellRing size={16} /> Aktifkan notifikasi browser
    </button>
  );
}

export default function Notifications() {
  const notifications = useRoleNotifications();
  const now = useApp((s) => s.sim.now);
  const markAllRead = useApp((s) => s.markAllRead);
  const clear = useApp((s) => s.clearNotifications);

  // tandai dibaca saat meninggalkan halaman
  useEffect(() => () => markAllRead(), [markAllRead]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Notifikasi</h1>
        {notifications.length > 0 && (
          <button className="btn-ghost" onClick={clear}>
            <Trash2 size={16} /> Hapus semua
          </button>
        )}
      </div>
      <div className="card mt-3 p-3">
        <BrowserNotifToggle />
      </div>
      {notifications.length === 0 ? (
        <div className="card mt-3 flex flex-col items-center gap-2 p-8 text-center text-sm text-slate-600">
          <BellOff size={28} className="text-slate-400" />
          Belum ada notifikasi untuk peran ini.
          <Link to="/app/pengaturan" className="btn-ghost">
            Picu lewat simulator
          </Link>
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {notifications.map((n) => {
            const k = KIND[n.kind];
            return (
              <li key={n.id}>
                <Link to={n.href} className={`card flex gap-3 p-3 ${n.read ? '' : 'border-accent-500 bg-accent-50'}`}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${k.cls}`}>
                    <k.Icon size={18} aria-hidden />
                  </span>
                  <span className="flex-1">
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      {k.label}
                      {!n.read && <span className="ml-2 text-red-700">· baru</span>}
                    </span>
                    <span className="block text-sm font-semibold">{n.message}</span>
                    <span className="text-xs text-slate-500">{fmtRelative(n.createdAt, now)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
