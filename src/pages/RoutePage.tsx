import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Marker, Polyline, Tooltip } from 'react-leaflet';
import { AlertTriangle, CalendarCheck, CheckSquare, ClipboardCheck, ExternalLink, Info, Square, TrendingDown, Truck } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useWorkshopRows, type WorkshopRow } from '../store/derived';
import { nearestNeighbor, planTrips, routeLength, estimateMinutes, googleMapsUrl, ROAD_FACTOR, type Stop, type TripPlan } from '../lib/route';
import { fmtDuration, fmtKm, fmtL, fmtPct, fmtDateTime } from '../lib/format';
import { BaseMap, numberIcon } from '../components/MapParts';
import { Note, ProBadge, ProGate, SectionTitle, StatusBadge, TierBadge, useProLocked } from '../components/ui';
import type { Collector, LatLng } from '../lib/types';

const TRIP_COLORS = ['#0B2A66', '#d97706', '#1FA3A0', '#7c3aed', '#be123c', '#0369a1'];

interface RStop extends Stop {
  name: string;
  row: WorkshopRow;
}

const toStop = (r: WorkshopRow): RStop => ({ id: r.w.id, lat: r.w.lat, lng: r.w.lng, liters: Math.round(r.liters), name: r.w.name, row: r });

/** Pecah sesuai urutan daftar apa adanya (tanpa optimasi) — pembanding. */
function naiveKm(depot: LatLng, stops: Stop[], cap: number): number {
  let total = 0;
  let cur: Stop[] = [];
  let load = 0;
  for (const s of stops) {
    if (cur.length && load + s.liters > cap) {
      total += routeLength(depot, cur);
      cur = [];
      load = 0;
    }
    cur.push(s);
    load += s.liters;
  }
  return total + routeLength(depot, cur);
}

export default function RoutePage() {
  const role = useApp((s) => s.role);
  const collectors = useApp((s) => s.collectors);
  const activeCollectorId = useApp((s) => s.activeCollectorId);
  const setActiveCollector = useApp((s) => s.setActiveCollector);
  const collector = collectors.find((c) => c.id === activeCollectorId) ?? collectors[0];
  const isAgg = role === 'aggregator';
  const locked = useProLocked();

  return (
    <div>
      <h1 className="text-xl font-bold">{locked ? 'Rute penjemputan' : 'Optimasi Rute'}</h1>
      <p className="text-sm text-slate-600">
        {isAgg
          ? 'Pilih pengepul & bengkel, sistem menyusun urutan terpendek sesuai kapasitas kendaraan, lalu tugaskan.'
          : locked
            ? 'Rute sederhana: otomatis berisi bengkel siap jemput, diurutkan dari yang terdekat.'
            : 'Rute penjemputan hari ini dari pangkalan Anda.'}
      </p>
      {isAgg && (
        <div className="card mt-3 p-3">
          <label className="label" htmlFor="route-collector">Tugaskan ke pengepul</label>
          <select id="route-collector" className="input" value={collector.id} onChange={(e) => setActiveCollector(e.target.value)}>
            {collectors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.vehicle} {c.capacityL} L
              </option>
            ))}
          </select>
        </div>
      )}
      {locked ? <BasicRoute collector={collector} /> : <RoutePlanner collector={collector} />}
    </div>
  );
}

/** Paket Basic: rute sederhana nearest-neighbor dari semua bengkel siap jemput (tanpa 2-opt & tanpa pecah trip). */
function BasicRoute({ collector }: { collector: Collector }) {
  const rows = useWorkshopRows();
  const ready = rows.filter((r) => r.w.collectorId === collector.id && r.status !== 'offline' && (r.status === 'full' || r.requested));
  const key = ready.map((r) => `${r.w.id}:${Math.round(r.liters / 5)}`).join(',');
  const stops = useMemo(() => nearestNeighbor(collector, ready.map(toStop)), [key, collector.lat, collector.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const km = routeLength(collector, stops);
  const liters = stops.reduce((a, s) => a + s.liters, 0);
  const plan: TripPlan<RStop> = { trips: stops.length ? [{ stops, liters, distanceKm: km }] : [], totalKm: km, totalLiters: liters, oversize: [] };
  return (
    <>
      {liters > collector.capacityL && (
        <div className="mt-3">
          <Note tone="warn">
            Total {fmtL(liters)} melebihi kapasitas kendaraan {fmtL(collector.capacityL)}. Rute sederhana tidak memecah trip otomatis — fitur itu ada di Optimasi Rute (Pro).
          </Note>
        </div>
      )}
      <RouteResult plan={plan} collector={collector} />
      <SectionTitle right={<ProBadge />}>Optimasi Rute</SectionTitle>
      <ProGate title="Optimasi Rute (Pro)" desc="Pilih bengkel sendiri, urutan dioptimasi dengan 2-opt dan dipecah per trip sesuai kapasitas kendaraan.">
        <div className="card space-y-2 p-3">
          {ready.slice(0, 4).map((r) => (
            <div key={r.w.id} className="flex items-center gap-2 text-sm">
              <CheckSquare size={18} className="text-brand-700" /> {r.w.name}
            </div>
          ))}
          <div className="rounded-xl bg-ok-50 p-3 text-sm font-semibold text-ok-800">Contoh: rute optimal vs. urutan daftar, dipecah per trip</div>
        </div>
      </ProGate>
    </>
  );
}

function RoutePlanner({ collector }: { collector: Collector }) {
  const rows = useWorkshopRows();
  const role = useApp((s) => s.role);
  const selection = useApp((s) => s.routeSelection);
  const toggle = useApp((s) => s.toggleRoute);
  const setSelection = useApp((s) => s.setRouteSelection);
  const schedule = useApp((s) => s.schedules[collector.id]);
  const cap = collector.capacityL;
  const depot = collector;

  // bengkel wilayah pengepul ini, ditambah bengkel lain yang dipilih manual dari peta
  const candidates = rows
    .filter((r) => r.status !== 'offline' && (r.w.collectorId === collector.id || selection.includes(r.w.id)))
    .sort((a, b) => Number(b.requested) - Number(a.requested) || b.pct - a.pct);
  const selected = selection.map((id) => candidates.find((r) => r.w.id === id)).filter((r): r is WorkshopRow => !!r);
  const stops = selected.map(toStop);
  const key = stops.map((s) => `${s.id}:${Math.round(s.liters / 5)}`).join(',');
  const plan = useMemo(() => planTrips(depot, stops, cap), [key, depot.lat, depot.lng, cap]); // eslint-disable-line react-hooks/exhaustive-deps
  const naive = useMemo(() => naiveKm(depot, stops, cap), [key, depot.lat, depot.lng, cap]); // eslint-disable-line react-hooks/exhaustive-deps
  const saving = naive > 0 ? ((naive - plan.totalKm) / naive) * 100 : 0;
  const deferable = plan.trips.length > 1 ? plan.trips.slice(1).flatMap((t) => t.stops).sort((a, b) => a.row.pct - b.row.pct).slice(0, 4) : [];

  return (
    <>
      {role === 'collector' && schedule && (
        <div className="mt-3">
          <Note>
            <p className="flex items-center gap-2 font-bold">
              <Truck size={16} /> Rute ditugaskan pengumpul berizin ({fmtDateTime(schedule.createdAt)})
            </p>
            <p className="mt-1">{schedule.trips.flat().length} bengkel.</p>
            <button className="btn-primary mt-2 w-full" onClick={() => setSelection(schedule.trips.flat())}>
              Pakai rute yang ditugaskan
            </button>
          </Note>
        </div>
      )}

      <SectionTitle
        right={
          <div className="flex gap-1">
            <button
              className="btn-ghost min-h-9 px-2 text-xs"
              onClick={() => setSelection(candidates.filter((r) => r.status === 'full' || r.requested).map((r) => r.w.id))}
            >
              Pilih yang siap
            </button>
            {selection.length > 0 && (
              <button className="btn-ghost min-h-9 px-2 text-xs" onClick={() => setSelection([])}>
                Kosongkan
              </button>
            )}
          </div>
        }
      >
        Pilih bengkel ({selected.length})
      </SectionTitle>
      <ul className="card divide-y divide-slate-100">
        {candidates.map((r) => {
          const on = selection.includes(r.w.id);
          return (
            <li key={r.w.id}>
              <button onClick={() => toggle(r.w.id)} className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left" aria-pressed={on}>
                {on ? <CheckSquare size={20} className="shrink-0 text-brand-700" /> : <Square size={20} className="shrink-0 text-slate-400" />}
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    {on && <span className="text-xs text-slate-500">#{selection.indexOf(r.w.id) + 1}</span>}
                    <span className="truncate">{r.w.name}</span>
                    <TierBadge tier={r.w.tier} />
                  </span>
                  <span className="text-xs text-slate-600">
                    {r.estimated ? '±' : ''}
                    {fmtL(r.liters)} · {fmtPct(r.pct)} {r.requested ? '· minta jemput' : ''}
                  </span>
                </span>
                <StatusBadge status={r.status} />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-1 text-[11px] text-slate-500">#urutan = urutan Anda mencentang (dipakai sebagai pembanding).</p>

      {stops.length > 1 && (
        <div className="card mt-4 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-brand-700">
            <TrendingDown size={18} /> Bukti nilai Optimasi Rute
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-slate-100 p-3">
              <p className="text-xs text-slate-600">Sesuai urutan daftar</p>
              <p className="font-display text-lg font-bold">{fmtKm(naive * ROAD_FACTOR)}</p>
            </div>
            <div className="rounded-xl bg-ok-50 p-3">
              <p className="text-xs text-ok-800">Rute optimal</p>
              <p className="font-display text-lg font-bold text-ok-800">{fmtKm(plan.totalKm * ROAD_FACTOR)}</p>
            </div>
          </div>
          <p className="mt-2 text-center text-sm">
            {saving > 0.5 ? (
              <>
                Hemat <b>{fmtKm((naive - plan.totalKm) * ROAD_FACTOR)}</b> ({saving.toFixed(0)}%) per putaran
              </>
            ) : (
              'Urutan daftar Anda sudah optimal.'
            )}
          </p>
        </div>
      )}

      {plan.trips.length > 1 && (
        <div className="mt-3">
          <Note tone="warn">
            <p className="flex items-center gap-2 font-bold">
              <AlertTriangle size={18} /> Melebihi kapasitas kendaraan
            </p>
            <p className="mt-1">
              Total {fmtL(plan.totalLiters)} &gt; kapasitas {collector.vehicle.toLowerCase()} {fmtL(cap)}. Rute dipecah menjadi {plan.trips.length} trip (kembali ke pangkalan untuk bongkar).
            </p>
            {deferable.length > 0 && (
              <div className="mt-2">
                <p>Atau tunda bengkel yang isinya paling rendah:</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {deferable.map((s) => (
                    <button key={s.id} onClick={() => toggle(s.id)} className="min-h-9 rounded-lg border border-accent-500 bg-white px-2 text-xs font-semibold">
                      Tunda {s.name.replace('Bengkel ', '')} ({fmtPct(s.row.pct)})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Note>
        </div>
      )}
      {plan.oversize.length > 0 && (
        <p className="mt-2 text-xs text-accent-700">Catatan: {plan.oversize.map((s) => s.name).join(', ')} melebihi kapasitas kendaraan — hanya bisa diambil sebagian.</p>
      )}

      <RouteResult plan={plan} collector={collector} />
    </>
  );
}

function RouteResult({ plan, collector }: { plan: TripPlan<RStop>; collector: Collector }) {
  const role = useApp((s) => s.role);
  const setSchedule = useApp((s) => s.setSchedule);
  const schedule = useApp((s) => s.schedules[collector.id]);
  const now = useApp((s) => s.sim.now);
  const depot = collector;
  const allStops = plan.trips.flatMap((t) => t.stops);
  const minutes = estimateMinutes(plan.totalKm, allStops.length);
  const tripIds = plan.trips.map((t) => t.stops.map((s) => s.id));
  const isScheduled = !!schedule && JSON.stringify(schedule.trips) === JSON.stringify(tripIds);

  if (allStops.length === 0) {
    return <p className="card mt-4 p-4 text-sm text-slate-600">Belum ada bengkel di rute. Centang bengkel di atas atau tekan "Pilih yang siap".</p>;
  }

  return (
    <>
      <SectionTitle>Hasil rute</SectionTitle>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="card p-2">
          <p className="text-[11px] text-slate-600">Total jarak*</p>
          <p className="font-display font-bold">{fmtKm(plan.totalKm * ROAD_FACTOR)}</p>
        </div>
        <div className="card p-2">
          <p className="text-[11px] text-slate-600">Perkiraan waktu</p>
          <p className="font-display font-bold">{fmtDuration(minutes)}</p>
        </div>
        <div className="card p-2">
          <p className="text-[11px] text-slate-600">Total oli</p>
          <p className="font-display font-bold">{fmtL(plan.totalLiters)}</p>
        </div>
      </div>
      <p className="mt-1 flex items-start gap-1 text-[11px] text-slate-500">
        <Info size={12} className="mt-0.5 shrink-0" />
        *Jarak masih perkiraan: garis lurus (haversine) {fmtKm(plan.totalKm)} × faktor jalan {ROAD_FACTOR.toLocaleString('id-ID')}. Waktu: 30 km/jam + 15 menit per stop.
      </p>

      <div className="mt-3">
        <BaseMap fit={allStops} bases={[{ lat: depot.lat, lng: depot.lng, label: 'Start', title: `Pangkalan ${collector.name}` }]} className="h-72">
          {plan.trips.map((t, ti) => (
            <Polyline
              key={ti}
              positions={[[depot.lat, depot.lng], ...t.stops.map((s) => [s.lat, s.lng] as [number, number]), [depot.lat, depot.lng]]}
              pathOptions={{ color: TRIP_COLORS[ti % TRIP_COLORS.length], weight: 4, opacity: 0.85, dashArray: ti ? '8 6' : undefined }}
            />
          ))}
          {plan.trips.flatMap((t, ti) =>
            t.stops.map((s, si) => (
              <Marker key={s.id} position={[s.lat, s.lng]} icon={numberIcon(plan.trips.length > 1 ? `${ti + 1}.${si + 1}` : si + 1, TRIP_COLORS[ti % TRIP_COLORS.length])}>
                <Tooltip>
                  {s.name} — {fmtL(s.liters)}
                </Tooltip>
              </Marker>
            )),
          )}
        </BaseMap>
      </div>

      {plan.trips.map((t, ti) => (
        <div key={ti} className="card mt-3 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-bold">
              <span className="inline-block h-3 w-3 rounded-full" style={{ background: TRIP_COLORS[ti % TRIP_COLORS.length] }} />
              {plan.trips.length > 1 ? `Trip ${ti + 1}` : 'Urutan stop'}
            </p>
            <p className="text-xs text-slate-600">
              {fmtKm(t.distanceKm * ROAD_FACTOR)} · {fmtL(t.liters)}
            </p>
          </div>
          <ol className="space-y-1.5 text-sm">
            <li className="text-xs text-slate-600">Berangkat dari {collector.baseLabel}</li>
            {t.stops.map((s, si) => (
              <li key={s.id} className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: TRIP_COLORS[ti % TRIP_COLORS.length] }}>
                  {si + 1}
                </span>
                <Link to={`/app/bengkel/${s.id}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                  {s.name}
                </Link>
                <span className="text-xs text-slate-600">{fmtL(s.liters)}</span>
                {role === 'collector' && (
                  <Link to={`/app/serah-terima?bengkel=${s.id}`} className="btn-ghost min-h-9 px-2" aria-label={`Serah terima di ${s.name}`}>
                    <ClipboardCheck size={16} />
                  </Link>
                )}
              </li>
            ))}
            <li className="text-xs text-slate-600">Kembali ke pangkalan</li>
          </ol>
          <a href={googleMapsUrl(depot, t.stops)} target="_blank" rel="noreferrer" className="btn-secondary mt-3 w-full">
            <ExternalLink size={16} /> Buka di Google Maps
          </a>
        </div>
      ))}

      <button
        className={`${isScheduled ? 'btn-secondary' : 'btn-primary'} mt-3 w-full`}
        onClick={() => setSchedule(collector.id, isScheduled ? null : { createdAt: now, collectorId: collector.id, trips: tripIds })}
      >
        <CalendarCheck size={18} />
        {isScheduled
          ? `Terjadwal (${fmtDateTime(schedule!.createdAt)}) — batalkan`
          : role === 'aggregator'
            ? `Tugaskan ke ${collector.name.replace(' (Demo)', '')}`
            : 'Tetapkan sebagai rute hari ini'}
      </button>
      <p className="mt-1 text-center text-[11px] text-slate-500">Jadwal terlihat oleh pengepul dan di tampilan bengkel.</p>
    </>
  );
}
