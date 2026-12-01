import { Link } from 'react-router-dom';
import { BadgeCheck, PackageCheck, Route, ScanLine, Truck } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useWorkshopRows } from '../store/derived';
import { fmtL } from '../lib/format';
import { Note, SectionTitle, Stat } from '../components/ui';
import { WorkshopCard } from '../components/WorkshopCard';

export function CollectorPicker() {
  const collectors = useApp((s) => s.collectors);
  const id = useApp((s) => s.activeCollectorId);
  const set = useApp((s) => s.setActiveCollector);
  return (
    <div>
      <label className="label" htmlFor="collector-pick">Masuk sebagai pengepul (demo)</label>
      <select id="collector-pick" className="input" value={id} onChange={(e) => set(e.target.value)}>
        {collectors.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function CollectorHome() {
  const rows = useWorkshopRows();
  const id = useApp((s) => s.activeCollectorId);
  const c = useApp((s) => s.collectors.find((x) => x.id === id))!;
  const aggregator = useApp((s) => s.aggregator);
  const pickups = useApp((s) => s.pickups);
  const schedule = useApp((s) => s.schedules[id]);

  const mine = rows.filter((r) => r.w.collectorId === id);
  const ready = mine.filter((r) => r.status === 'full' || r.requested).sort((a, b) => Number(b.requested) - Number(a.requested) || b.pct - a.pct);
  const others = mine.filter((r) => !ready.includes(r)).sort((a, b) => b.pct - a.pct);
  const pending = pickups.filter((p) => p.collectorId === id && !p.depositId);
  const pendingL = pending.reduce((a, p) => a + p.volumeL, 0);

  return (
    <div>
      <CollectorPicker />

      <div className="card mt-3 flex items-center gap-3 p-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ok-500 text-white">
          <BadgeCheck size={22} aria-hidden />
        </span>
        <div className="text-sm">
          <p className="font-bold">Mitra terverifikasi</p>
          <p className="text-xs text-slate-600">
            Legal mengangkut oli bekas atas nama {aggregator.name} & dapat pasokan rutin dari {mine.length} bengkel.
          </p>
        </div>
      </div>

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
            Rute hari ini sudah ditugaskan: <b>{schedule.trips.flat().length} bengkel</b> dalam {schedule.trips.length} trip.{' '}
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

      <SectionTitle>Bengkel lain di wilayah Anda</SectionTitle>
      <div className="space-y-3">
        {others.map((r) => (
          <WorkshopCard key={r.w.id} row={r} />
        ))}
      </div>
    </div>
  );
}
