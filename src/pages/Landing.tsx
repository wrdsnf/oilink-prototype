import { useNavigate } from 'react-router-dom';
import { ChevronRight, QrCode, Radio, Scale } from 'lucide-react';
import { useApp } from '../store/useApp';
import { Wordmark } from '../components/ui';
import { ROLES, ROLE_ORDER } from '../components/roles';

export default function Landing() {
  const nav = useNavigate();
  const setRole = useApp((s) => s.setRole);

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-700 to-brand-900 text-white">
      <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-8">
        <div className="mb-6 inline-flex self-start rounded-full bg-accent-500 px-3 py-1 text-xs font-bold text-slate-900">
          Prototype — data disimulasikan
        </div>
        <Wordmark light className="text-5xl" />
        <h1 className="mt-4 text-2xl font-bold leading-snug">Lacak oli bekas dari bengkel sampai pengolah resmi</h1>
        <p className="mt-3 rounded-xl bg-white/10 p-3 text-sm text-brand-50">
          Hanya <b className="text-accent-400">±10%</b> oli bekas sampai ke pengolah resmi. Sisanya hilang tanpa jejak — sebagian jadi bahan oli palsu atau mencemari lingkungan.
        </p>

        <ul className="mt-5 space-y-3 text-sm text-brand-50">
          {[
            { Icon: QrCode, t: 'Lapis QR: setiap drum bengkel punya stiker QR — lapor isi & serah terima tercatat.' },
            { Icon: Radio, t: 'Lapis IoT: bengkel besar memakai sensor ultrasonik + ESP32, isi drum terukur otomatis.' },
            { Icon: Scale, t: 'Neraca liter: diambil dari bengkel vs disetor ke pengolah — selisih ditandai "Potensi kebocoran".' },
          ].map(({ Icon, t }) => (
            <li key={t} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-accent-400">
                <Icon size={16} aria-hidden />
              </span>
              {t}
            </li>
          ))}
        </ul>

        <div className="mt-auto space-y-2.5 pt-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">Masuk sebagai</p>
          {ROLE_ORDER.map((r, i) => {
            const m = ROLES[r];
            return (
              <button
                key={r}
                onClick={() => {
                  setRole(r);
                  nav('/app');
                }}
                className={`btn min-h-14 w-full justify-between text-left ${i === 0 ? 'bg-accent-500 text-slate-900 hover:bg-accent-400' : 'bg-white text-brand-800 hover:bg-brand-50'}`}
              >
                <span className="flex items-center gap-3">
                  <m.Icon size={20} aria-hidden />
                  <span>
                    <span className="block">{m.label}</span>
                    <span className={`block text-[11px] font-medium ${i === 0 ? 'text-slate-800' : 'text-slate-600'}`}>{m.desc}</span>
                  </span>
                </span>
                <ChevronRight size={18} className="shrink-0" />
              </button>
            );
          })}
          <p className="pt-2 text-center text-[11px] text-brand-200">Tanpa login. Semua nama bengkel, pengepul, pengumpul, dan merek pelumas adalah fiktif.</p>
        </div>
      </div>
    </div>
  );
}
