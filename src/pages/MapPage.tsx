import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Marker } from 'react-leaflet';
import { Check, Info, Plus, X } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useWorkshopRows } from '../store/derived';
import { BaseMap, statusIcon, type MapBase } from '../components/MapParts';
import { FillBar, STATUS_META, StatusBadge, TierBadge, type FillStatus } from '../components/ui';
import { fmtL, fmtPct, fmtRelative } from '../lib/format';

export default function MapPage() {
  const rows = useWorkshopRows();
  const [sel, setSel] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'qr' | 'iot'>('all');
  const now = useApp((s) => s.sim.now);
  const aggregator = useApp((s) => s.aggregator);
  const collectors = useApp((s) => s.collectors);
  const routeSelection = useApp((s) => s.routeSelection);
  const toggleRoute = useApp((s) => s.toggleRoute);
  const visible = rows.filter((r) => filter === 'all' || r.w.tier === filter);
  const row = rows.find((r) => r.w.id === sel);
  const inRoute = row ? routeSelection.includes(row.w.id) : false;

  const bases: MapBase[] = [
    { ...aggregator, label: 'PKL', title: `${aggregator.name} — gudang pengumpul berizin` },
    ...collectors.map((c, i) => ({ lat: c.lat, lng: c.lng, label: `P${i + 1}`, title: `${c.name} (pengepul)`, color: '#1a418d' })),
  ];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Peta bengkel DIY</h1>
        <div className="flex rounded-xl bg-white p-0.5 text-xs font-bold shadow-sm" role="group" aria-label="Filter lapis">
          {(['all', 'qr', 'iot'] as const).map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} className={`min-h-9 rounded-[10px] px-3 ${filter === f ? 'bg-brand-700 text-white' : 'text-slate-600'}`}>
              {f === 'all' ? 'Semua' : f === 'qr' ? 'QR' : 'Sensor'}
            </button>
          ))}
        </div>
      </div>
      <div className="relative">
        <BaseMap fit={visible.map((r) => r.w)} bases={bases} className="h-[58vh]">
          {visible.map((r) => (
            <Marker
              key={r.w.id}
              position={[r.w.lat, r.w.lng]}
              icon={statusIcon(r.status, r.status === 'offline' ? 'OFF' : fmtPct(r.pct), r.w.tier, sel === r.w.id)}
              eventHandlers={{ click: () => setSel(r.w.id) }}
              title={`${r.w.name}: ${STATUS_META[r.status].label}`}
            />
          ))}
        </BaseMap>

        {row && (
          <div className="card absolute inset-x-2 bottom-2 z-[400] p-3 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-bold">
                  <span className="truncate">{row.w.name}</span> <TierBadge tier={row.w.tier} />
                </p>
                <p className="text-xs text-slate-600">
                  {row.w.address} · {row.collector?.name}
                </p>
              </div>
              <button className="btn-ghost -mr-1 -mt-1 px-2" onClick={() => setSel(null)} aria-label="Tutup ringkasan">
                <X size={18} />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-sm">
              <span>
                {row.estimated && '±'}
                <b>{fmtL(row.liters)}</b> / {row.w.drum.capacityL} L ({fmtPct(row.pct)})
              </span>
              <StatusBadge status={row.status} />
            </div>
            <div className="mt-2">
              <FillBar pct={row.pct} thrPct={row.thrPct} status={row.status} estimated={row.estimated} />
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {row.estimated ? 'Estimasi dari laporan QR' : 'Sensor'} · {fmtRelative(row.updatedAt, now)}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link to={`/app/bengkel/${row.w.id}`} className="btn-secondary">
                <Info size={16} /> Lihat detail
              </Link>
              <button className={inRoute ? 'btn-secondary' : 'btn-primary'} onClick={() => toggleRoute(row.w.id)}>
                {inRoute ? <Check size={16} /> : <Plus size={16} />} {inRoute ? 'Di rute' : 'Tambah ke rute'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2" aria-label="Legenda">
        {(['low', 'mid', 'full', 'offline'] as FillStatus[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5 text-xs text-slate-700">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ background: STATUS_META[s].hex }} />
            {s === 'low' ? '< 50%' : s === 'mid' ? '50% – ambang' : s === 'full' ? '! ≥ ambang' : '× sensor offline'}
          </span>
        ))}
        <span className="flex items-center gap-1 text-xs text-slate-700"><TierBadge tier="qr" /> stiker QR (estimasi)</span>
        <span className="flex items-center gap-1 text-xs text-slate-700"><TierBadge tier="iot" /> sensor IoT</span>
        <span className="text-xs text-slate-700"><b>PKL</b> pengumpul berizin · <b>P1–P3</b> pengepul</span>
      </div>
      {routeSelection.length > 0 && (
        <Link to="/app/rute" className="btn-primary mt-3 w-full">
          Buka Optimasi Rute ({routeSelection.length} dipilih)
        </Link>
      )}
    </div>
  );
}
