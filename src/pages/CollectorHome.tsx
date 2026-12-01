import { Link } from 'react-router-dom';
import { BadgeCheck, ChevronRight, PackageCheck, Plus, Route, ScanLine, Truck } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useLedger, useSubscription, useWorkshopRows } from '../store/derived';
import { PLANS, rupiah } from '../lib/pricing';
import { fmtL, fmtPct } from '../lib/format';
import { Note, ProBadge, ProGate, SectionTitle, Stat, STATUS_META, StatusBadge } from '../components/ui';
import { WorkshopCard } from '../components/WorkshopCard';
import { LeakBadge } from './Ledger';

export default function CollectorHome() {
  const rows = useWorkshopRows();
  const id = useApp((s) => s.activeCollectorId);
  const c = useApp((s) => s.collectors.find((x) => x.id === id))!;
  const aggregator = useApp((s) => s.aggregator);
  const pickups = useApp((s) => s.pickups);
  const schedule = useApp((s) => s.schedules[id]);
  const sub = useSubscription();
  const ledger = useLedger().find((l) => l.collectorId === id);

  const mine = rows.filter((r) => r.w.collectorId === id);
  const ready = mine.filter((r) => r.status === 'full' || r.requested).sort((a, b) => Number(b.requested) - Number(a.requested) || b.pct - a.pct);
  const pending = pickups.filter((p) => p.collectorId === id && !p.depositId);
  const pendingL = pending.reduce((a, p) => a + p.volumeL, 0);
  const totalL = mine.reduce((a, r) => a + r.liters, 0);
  const pctBar = Math.min(100, (sub.workshops / (sub.plan === 'basic' ? sub.max : sub.included)) * 100);

  return (
    <div>
      <p className="text-xs font-medium text-slate-500">App pengepul</p>
      <h1 className="text-xl font-bold">{c.name}</h1>
      <p className="flex items-center gap-1 text-xs font-semibold text-ok-800">
        <BadgeCheck size={14} /> Mitra terverifikasi {aggregator.name}
      </p>

      <Link to="/app/tagihan" className="card mt-3 block p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold">
            Paket <span className={`rounded px-1.5 py-0.5 text-xs ${sub.plan === 'pro' ? 'bg-accent-500 text-slate-900' : 'bg-brand-700 text-white'}`}>{PLANS[sub.plan].name}</span>
          </p>
          <span className="flex items-center gap-1 text-xs text-slate-600">
            {rupiah(sub.fee.total)}/bln <ChevronRight size={14} />
          </span>
        </div>
        <p className="mt-2 font-display text-lg font-bold">{sub.quotaLabel}</p>
        <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${sub.full && sub.plan === 'basic' ? 'bg-red-600' : sub.fee.extraWorkshops ? 'bg-accent-500' : 'bg-ok-500'}`} style={{ width: `${pctBar}%` }} />
        </div>
        {sub.plan === 'basic' && sub.full && <p className="mt-1 text-xs font-semibold text-red-700">Kuota Basic penuh — upgrade ke Pro untuk menambah bengkel.</p>}
      </Link>
      <Link to="/app/bengkel-baru" className="btn-secondary mt-2 w-full">
        <Plus size={18} /> Tambah bengkel
      </Link>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Stat Icon={Truck} label={c.vehicle} value={fmtL(c.capacityL)} sub="kapasitas kendaraan" />
        <Stat Icon={PackageCheck} tone={pendingL ? 'amber' : 'ok'} label="Belum disetor" value={fmtL(pendingL)} sub={`${pending.length} serah terima`} />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Link to="/app/rute" className="btn-secondary flex-col gap-0.5 py-2 text-xs">
          <Route size={18} /> Rute
        </Link>
        <Link to="/app/serah-terima" className="btn-primary flex-col gap-0.5 py-2 text-xs">
          <ScanLine size={18} /> Scan QR
        </Link>
        <Link to="/app/setor" className="btn-warn flex-col gap-0.5 py-2 text-xs">
          <PackageCheck size={18} /> Setor
        </Link>
      </div>

      {schedule && (
        <div className="mt-3">
          <Note>
            Rute hari ini: <b>{schedule.trips.flat().length} bengkel</b> dalam {schedule.trips.length} trip.{' '}
            <Link to="/app/rute" className="font-semibold underline">
              Lihat rute
            </Link>
          </Note>
        </div>
      )}

      <SectionTitle>Siap dijemput ({ready.length})</SectionTitle>
      {ready.length === 0 ? (
        <p className="card p-4 text-sm text-slate-600">Belum ada bengkel yang siap dijemput.</p>
      ) : (
        <div className="space-y-3">
          {ready.map((r) => (
            <WorkshopCard key={r.w.id} row={r} />
          ))}
        </div>
      )}

      <SectionTitle right={<ProBadge />}>Dashboard isi semua drum</SectionTitle>
      <ProGate title="Dashboard isi semua drum" desc="Pantau isi drum semua bengkel langganan sekaligus, plus prediksi kapan penuh.">
        <div className="card p-3">
          <div className="mb-3 flex items-baseline justify-between">
            <p className="text-sm text-slate-600">Total oli di {mine.length} drum</p>
            <p className="font-display font-bold">{fmtL(totalL)}</p>
          </div>
          <ul className="divide-y divide-slate-100">
            {[...mine]
              .sort((a, b) => b.pct - a.pct)
              .map((r) => (
                <li key={r.w.id}>
                  <Link to={`/app/bengkel/${r.w.id}`} className="flex items-center gap-3 py-2">
                    <span className="w-28 shrink-0 truncate text-xs font-semibold sm:w-44">{r.w.name.replace('Bengkel ', '')}</span>
                    <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span className={`absolute inset-y-0 left-0 rounded-full ${STATUS_META[r.status].bar}`} style={{ width: `${r.pct}%` }} />
                    </span>
                    <span className="w-24 text-right text-xs tabular-nums">
                      {r.status === 'offline' ? <StatusBadge status="offline" /> : `${r.estimated ? '±' : ''}${fmtL(r.liters)} · ${fmtPct(r.pct)}`}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </ProGate>

      <SectionTitle right={<ProBadge />}>Neraca liter Anda (90 hari)</SectionTitle>
      <ProGate compact title="Neraca liter" desc="Bandingkan liter yang diambil dengan yang disetor — bukti Anda pengepul yang jujur.">
        {ledger ? (
          <div className="card p-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[11px] text-slate-600">Diambil</p>
                <p className="font-display font-bold">{fmtL(ledger.takenL)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[11px] text-slate-600">Disetor</p>
                <p className="font-display font-bold">{fmtL(ledger.depositedL)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[11px] text-slate-600">Selisih</p>
                <p className="font-display font-bold">{ledger.gapPct.toFixed(1)}%</p>
              </div>
            </div>
            <div className="mt-2">
              <LeakBadge gapPct={ledger.gapPct} leak={ledger.leak} />
            </div>
          </div>
        ) : (
          <p className="card p-4 text-sm">Belum ada data.</p>
        )}
      </ProGate>
    </div>
  );
}
