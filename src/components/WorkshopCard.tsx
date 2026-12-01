import { Link } from 'react-router-dom';
import { BellRing, ChevronRight, MapPin } from 'lucide-react';
import { useApp } from '../store/useApp';
import { fmtKm, fmtL, fmtPct, fmtRelative } from '../lib/format';
import type { WorkshopRow } from '../store/derived';
import { FillBar, StatusBadge, TierBadge } from './ui';

export function WorkshopCard({ row, showCollector = false }: { row: WorkshopRow; showCollector?: boolean }) {
  const now = useApp((s) => s.sim.now);
  const { w } = row;
  return (
    <Link to={`/app/bengkel/${w.id}`} className="card block p-3 transition hover:border-brand-300">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate font-bold">
            <span className="truncate">{w.name}</span> <TierBadge tier={w.tier} />
          </p>
          <p className="flex items-center gap-1 text-xs text-slate-600">
            <MapPin size={12} aria-hidden /> {w.kabupaten} · {fmtKm(row.distKm)} dari pengepul
          </p>
          {showCollector && row.collector && <p className="truncate text-xs text-slate-500">Pengepul: {row.collector.name}</p>}
        </div>
        <ChevronRight size={18} className="mt-1 shrink-0 text-slate-400" aria-hidden />
      </div>
      {row.requested && (
        <p className="mt-2 inline-flex items-center gap-1 rounded-md bg-accent-100 px-2 py-0.5 text-xs font-bold text-accent-700">
          <BellRing size={12} aria-hidden /> Minta jemput
        </p>
      )}
      <div className="mt-2 flex items-end justify-between gap-2">
        <p className="text-sm">
          {row.estimated && <span className="mr-1 text-xs font-semibold text-slate-500">±</span>}
          <span className="font-display text-lg font-bold">{fmtL(row.liters)}</span>
          <span className="text-slate-600"> / {w.drum.capacityL} L · {fmtPct(row.pct)}</span>
        </p>
        <StatusBadge status={row.status} />
      </div>
      <div className="mt-2">
        <FillBar pct={row.pct} thrPct={row.thrPct} status={row.status} estimated={row.estimated} />
      </div>
      <p className="mt-1.5 text-[11px] text-slate-500">
        {row.estimated
          ? `Estimasi · ${w.lastReport.source === 'pickup' ? 'dikosongkan' : 'lapor'} ${fmtRelative(row.updatedAt, now)}`
          : `Sensor · update ${fmtRelative(row.updatedAt, now)}`}
      </p>
    </Link>
  );
}
