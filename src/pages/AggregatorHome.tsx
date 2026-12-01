import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ChevronRight, Droplets, Radio, ScanLine, ShieldAlert, Store, Truck } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useLedger, useWorkshopRows } from '../store/derived';
import { predictThreshold } from '../lib/prediction';
import { fmtDateTime, fmtHours, fmtL, fmtPct } from '../lib/format';
import { SectionTitle, Stat } from '../components/ui';
import { WorkshopCard } from '../components/WorkshopCard';

export default function AggregatorHome() {
  const rows = useWorkshopRows();
  const ledger = useLedger();
  const aggregator = useApp((s) => s.aggregator);
  const collectors = useApp((s) => s.collectors);
  const pickups = useApp((s) => s.pickups);
  const deposits = useApp((s) => s.deposits);
  const history = useApp((s) => s.history);
  const now = useApp((s) => s.sim.now);

  const monthStart = now - 30 * 24 * 3600_000;
  const tracedMonth = pickups.filter((p) => p.createdAt >= monthStart).reduce((a, p) => a + p.volumeL, 0);
  const receivedMonth = deposits.filter((d) => d.createdAt >= monthStart).reduce((a, d) => a + d.receivedL, 0);
  const ready = rows.filter((r) => r.status === 'full' || r.requested).sort((a, b) => Number(b.requested) - Number(a.requested) || b.pct - a.pct);
  const readyL = ready.reduce((a, r) => a + r.liters, 0);
  const iot = rows.filter((r) => r.w.tier === 'iot');
  const leaks = ledger.filter((l) => l.leak);

  const predictions = useMemo(
    () =>
      iot
        .filter((r) => r.w.online)
        .map((r) => ({ r, p: predictThreshold(history[r.w.id] ?? [], r.liters, r.thrL, now) }))
        .sort((a, b) => (a.p.status === 'ok' ? a.p.hours : a.p.status === 'reached' ? -1 : 1e9) - (b.p.status === 'ok' ? b.p.hours : b.p.status === 'reached' ? -1 : 1e9)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [iot.map((r) => Math.round(r.liters)).join(), history],
  );

  return (
    <div>
      <p className="text-xs font-medium text-slate-500">Dashboard pengumpul berizin</p>
      <h1 className="text-xl font-bold">{aggregator.name}</h1>
      <p className="text-xs text-slate-500">{aggregator.license}</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Stat Icon={ScanLine} tone="ok" label="Tertelusur 30 hari" value={fmtL(tracedMonth)} sub={`${fmtL(receivedMonth)} sudah diterima di gudang`} />
        <Stat Icon={Droplets} tone="red" label="Siap jemput se-wilayah" value={fmtL(readyL)} sub={`${ready.length} bengkel`} />
        <Stat Icon={Store} label="Bengkel aktif" value={String(rows.length)} sub={`${rows.length - iot.length} QR · ${iot.length} sensor`} />
        <Stat Icon={Truck} tone="slate" label="Pengepul mitra" value={String(collectors.length)} sub="semua terverifikasi" />
      </div>

      <Link
        to="/app/neraca"
        className={`card mt-3 flex items-center gap-3 p-3 ${leaks.length ? 'border-red-300 bg-red-50' : 'border-ok-100 bg-ok-50'}`}
      >
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${leaks.length ? 'bg-red-600 text-white' : 'bg-ok-500 text-white'}`}>
          <ShieldAlert size={20} aria-hidden />
        </span>
        <span className="flex-1">
          <span className={`block font-bold ${leaks.length ? 'text-red-800' : 'text-ok-800'}`}>
            {leaks.length ? `${leaks.length} tanda potensi kebocoran` : 'Neraca liter aman'}
          </span>
          <span className="block text-xs text-slate-700">
            {leaks.length
              ? leaks.map((l) => `${collectors.find((c) => c.id === l.collectorId)?.name} (selisih ${Math.round(l.gapPct)}%)`).join(', ')
              : 'Semua pengepul menyetor sesuai yang diambil (selisih ≤ 10%).'}
          </span>
        </span>
        <ChevronRight size={18} className="text-slate-400" />
      </Link>

      <SectionTitle right={<Link to="/app/peta" className="text-xs font-semibold text-brand-700 underline">Lihat peta</Link>}>
        Siap dijemput & minta jemput
      </SectionTitle>
      {ready.length === 0 ? (
        <p className="card p-4 text-sm text-slate-600">Belum ada drum di atas ambang.</p>
      ) : (
        <div className="space-y-3">
          {ready.slice(0, 6).map((r) => (
            <WorkshopCard key={r.w.id} row={r} showCollector />
          ))}
          {ready.length > 6 && <p className="text-center text-xs text-slate-500">+{ready.length - 6} bengkel lain di peta</p>}
        </div>
      )}
      <Link to="/app/rute" className="btn-primary mt-3 w-full">
        Susun & tugaskan rute ke pengepul
      </Link>

      <SectionTitle>
        <span className="flex items-center gap-2">
          <Radio size={16} className="text-brand-700" /> Prediksi penuh (bengkel bersensor)
        </span>
      </SectionTitle>
      <ul className="card divide-y divide-slate-100">
        {predictions.map(({ r, p }) => (
          <li key={r.w.id}>
            <Link to={`/app/bengkel/${r.w.id}`} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{r.w.name}</span>
                <span className="text-xs text-slate-600">
                  {fmtL(r.liters)} · {fmtPct(r.pct)}
                </span>
              </span>
              <span className="text-right text-xs">
                {p.status === 'ok' ? (
                  <>
                    <b>± {fmtHours(p.hours)}</b>
                    <span className="block text-slate-500">{fmtDateTime(p.at)}</span>
                  </>
                ) : p.status === 'reached' ? (
                  <b className="text-red-700">Sudah di atas ambang</b>
                ) : (
                  <span className="text-slate-500">Tidak cukup data</span>
                )}
              </span>
            </Link>
          </li>
        ))}
        {iot.filter((r) => !r.w.online).map((r) => (
          <li key={r.w.id}>
            <Link to={`/app/bengkel/${r.w.id}`} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <span className="flex-1 truncate font-semibold">{r.w.name}</span>
              <span className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                <AlertTriangle size={12} /> Sensor offline
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
