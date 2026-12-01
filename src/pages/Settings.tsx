import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Info, Pause, Play, RotateCcw, ShieldAlert, Tags, Zap } from 'lucide-react';
import { useApp, LEAKY_COLLECTOR } from '../store/useApp';
import { useSubscription, useWorkshopRows } from '../store/derived';
import { PLANS, rupiah } from '../lib/pricing';
import { RoleSwitch } from '../components/Layout';
import { BrowserNotifToggle } from './Notifications';
import { SectionTitle } from '../components/ui';
import { fmtDateTime, fmtPct } from '../lib/format';

const SPEEDS = [1, 60, 600];

export default function Settings() {
  const nav = useNavigate();
  const sim = useApp((s) => s.sim);
  const setSim = useApp((s) => s.setSim);
  const rows = useWorkshopRows();
  const collectors = useApp((s) => s.collectors);
  const fillNow = useApp((s) => s.fillNow);
  const setOnline = useApp((s) => s.setOnline);
  const simulateLeak = useApp((s) => s.simulateLeak);
  const setRole = useApp((s) => s.setRole);
  const reset = useApp((s) => s.reset);
  const plan = useApp((s) => s.plan);
  const setPlan = useApp((s) => s.setPlan);
  const sub = useSubscription();
  const [fillId, setFillId] = useState(rows.find((r) => r.status !== 'full' && r.status !== 'offline')?.w.id ?? rows[0].w.id);
  const [leakId, setLeakId] = useState(collectors.find((c) => c.id !== LEAKY_COLLECTOR)?.id ?? collectors[0].id);
  const [leakDone, setLeakDone] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div>
      <h1 className="text-xl font-bold">Pengaturan</h1>

      <SectionTitle>Peran demo</SectionTitle>
      <div className="card flex items-center justify-between gap-3 p-3">
        <p className="text-sm text-slate-700">Lihat aplikasi sebagai:</p>
        <RoleSwitch />
      </div>

      <SectionTitle>Paket pengepul demo</SectionTitle>
      <div className="card flex items-center justify-between gap-3 p-3">
        <div className="text-sm">
          <p className="font-semibold">Saklar cepat Basic ⇄ Pro</p>
          <p className="text-xs text-slate-600">{sub.quotaLabel} · {rupiah(sub.fee.total)}/bulan</p>
        </div>
        <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold" role="group" aria-label="Paket">
          {(['basic', 'pro'] as const).map((p) => (
            <button
              key={p}
              aria-pressed={plan === p}
              onClick={() => setPlan(p)}
              className={`min-h-10 rounded-[10px] px-4 ${plan === p ? (p === 'pro' ? 'bg-accent-500 text-slate-900 shadow' : 'bg-brand-700 text-white shadow') : 'text-slate-600'}`}
            >
              {PLANS[p].name}
            </button>
          ))}
        </div>
      </div>

      <SectionTitle>Simulator</SectionTitle>
      <div className="card space-y-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold">{sim.running ? 'Simulasi berjalan' : 'Simulasi dijeda'}</p>
            <p className="text-xs text-slate-600">Jam simulasi: {fmtDateTime(sim.now)}</p>
          </div>
          <button className={sim.running ? 'btn-secondary' : 'btn-primary'} onClick={() => setSim({ running: !sim.running })}>
            {sim.running ? <Pause size={16} /> : <Play size={16} />} {sim.running ? 'Jeda' : 'Jalan'}
          </button>
        </div>
        <div>
          <p className="label">Kecepatan</p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Kecepatan simulasi">
            {SPEEDS.map((sp) => (
              <button
                key={sp}
                aria-pressed={sim.speed === sp}
                onClick={() => setSim({ speed: sp })}
                className={`btn border ${sim.speed === sp ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-300 bg-white'}`}
              >
                {sp}×
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">600× = 1 detik nyata ≈ 10 menit simulasi. Sensor & estimasi QR naik lebih cepat di jam kerja bengkel.</p>
        </div>
        <div>
          <label className="label" htmlFor="fill-ws">Isi drum sekarang (memicu notifikasi)</label>
          <div className="flex gap-2">
            <select id="fill-ws" className="input" value={fillId} onChange={(e) => setFillId(e.target.value)}>
              {rows.map((r) => (
                <option key={r.w.id} value={r.w.id}>
                  {r.w.name} ({r.w.tier === 'iot' ? 'sensor' : 'QR'}) — {fmtPct(r.pct)}
                </option>
              ))}
            </select>
            <button className="btn-warn shrink-0" onClick={() => fillNow(fillId)}>
              <Zap size={16} /> Isi
            </button>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="leak-col">Simulasikan kebocoran</label>
          <div className="flex gap-2">
            <select id="leak-col" className="input" value={leakId} onChange={(e) => setLeakId(e.target.value)}>
              {collectors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              className="btn shrink-0 bg-red-700 text-white hover:bg-red-800"
              onClick={() => {
                simulateLeak(leakId);
                setLeakDone(true);
              }}
            >
              <ShieldAlert size={16} /> Picu
            </button>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Pengepul menyetor hanya ±60% dari yang diambil → tanda "Potensi kebocoran" muncul di Neraca.</p>
          {leakDone && (
            <button
              className="btn-ghost mt-1 px-0 text-xs"
              onClick={() => {
                setRole('aggregator');
                nav(`/app/neraca/${leakId}`);
              }}
            >
              Lihat di neraca pengumpul berizin <ChevronRight size={14} />
            </button>
          )}
        </div>
        <div>
          <p className="label">Status sensor (bengkel besar)</p>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {rows
              .filter((r) => r.w.tier === 'iot')
              .map((r) => (
                <li key={r.w.id} className="flex items-center justify-between gap-2 px-3 py-1.5 text-sm">
                  <span className="truncate">{r.w.name}</span>
                  <label className="flex shrink-0 items-center gap-2 text-xs">
                    {r.w.online ? 'Online' : 'Offline'}
                    <input type="checkbox" className="h-5 w-5 accent-[#0B2A66]" checked={r.w.online} onChange={(e) => setOnline(r.w.id, e.target.checked)} aria-label={`Sensor ${r.w.name} online`} />
                  </label>
                </li>
              ))}
          </ul>
        </div>
      </div>

      <SectionTitle>Notifikasi</SectionTitle>
      <div className="card p-3">
        <BrowserNotifToggle />
      </div>

      <SectionTitle>Lainnya</SectionTitle>
      <div className="card divide-y divide-slate-100">
        <Link to="/app/tagihan" className="flex min-h-12 items-center gap-3 px-4 text-sm font-semibold">
          <Tags size={18} className="text-brand-700" /> Paket & Tagihan <ChevronRight size={16} className="ml-auto text-slate-400" />
        </Link>
        <Link to="/app/tentang" className="flex min-h-12 items-center gap-3 px-4 text-sm font-semibold">
          <Info size={18} className="text-brand-700" /> Tentang OILINK & prototype <ChevronRight size={16} className="ml-auto text-slate-400" />
        </Link>
      </div>

      <div className="mt-4">
        {confirmReset ? (
          <div className="card space-y-2 border-red-300 p-4">
            <p className="text-sm">Semua serah terima, setoran, notifikasi, dan pengaturan demo akan kembali ke awal.</p>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-secondary" onClick={() => setConfirmReset(false)}>
                Batal
              </button>
              <button
                className="btn bg-red-700 text-white hover:bg-red-800"
                onClick={() => {
                  reset();
                  setConfirmReset(false);
                }}
              >
                Ya, reset
              </button>
            </div>
          </div>
        ) : (
          <button className="btn-secondary w-full text-red-700" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={16} /> Reset data demo
          </button>
        )}
      </div>
    </div>
  );
}
