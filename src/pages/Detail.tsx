import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ClipboardCheck, Clock, MessageCircle, Plus, Ruler, Zap } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useWorkshopRows } from '../store/derived';
import { levelCmFromDistance } from '../lib/volume';
import { fmtDateTime, fmtL, fmtPct, fmtRelative, OIL_LABEL } from '../lib/format';
import { DrumIllustration, ProBadge, ProGate, SectionTitle, StatusBadge, TierBadge } from '../components/ui';
import { FillChart, PredictionCard } from '../components/SensorParts';

export default function Detail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const row = useWorkshopRows(true).find((r) => r.w.id === id);
  const now = useApp((s) => s.sim.now);
  const role = useApp((s) => s.role);
  const routeSelection = useApp((s) => s.routeSelection);
  const toggleRoute = useApp((s) => s.toggleRoute);
  const fillNow = useApp((s) => s.fillNow);
  const pickups = useApp((s) => s.pickups);
  const recent = useMemo(() => pickups.filter((p) => p.workshopId === id).slice(0, 5), [pickups, id]);

  if (!row) {
    return (
      <div className="card p-4">
        Bengkel tidak ditemukan.{' '}
        <Link to="/app" className="font-semibold text-brand-700 underline">
          Kembali
        </Link>
      </div>
    );
  }
  const { w, sensor, collector } = row;
  const inRoute = routeSelection.includes(w.id);
  const waText = encodeURIComponent(
    `Halo ${w.name}, kami dari ${collector?.name ?? 'pengepul OILINK'}. Drum oli bekas Anda ${row.estimated ? 'diperkirakan' : 'terpantau'} ${Math.round(row.liters)} L (${Math.round(row.pct)}%). Kami jadwalkan penjemputan, terima kasih.`,
  );

  return (
    <div>
      <button className="btn-ghost -ml-3 mb-1" onClick={() => nav(-1)}>
        <ArrowLeft size={18} /> Kembali
      </button>
      <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold leading-tight">
        {w.name} <TierBadge tier={w.tier} />
      </h1>
      {!w.enrolled && <p className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">Nonaktif — aktif kembali di paket Pro</p>}
      <p className="text-sm text-slate-600">
        {w.address}, {w.kabupaten}
      </p>
      <p className="text-xs text-slate-500">
        {OIL_LABEL[w.oilType]} · Drum {w.drumCode} · Pengepul: {collector?.name}
      </p>

      <div className="card mt-4">
        <div className="flex items-center gap-4 p-4">
          <DrumIllustration pct={row.pct} status={row.status} distanceCm={w.tier === 'iot' ? sensor?.distanceCm : undefined} />
          <div className="min-w-0 flex-1 space-y-2">
            <StatusBadge status={row.status} />
            <div>
              <p className="font-display text-3xl font-bold leading-none">
                {row.estimated && <span className="text-lg text-slate-500">± </span>}
                {fmtL(row.liters)}
              </p>
              <p className="text-sm text-slate-600">
                dari {w.drum.capacityL} L ({fmtPct(row.pct)})
              </p>
            </div>
            {row.requested && <p className="rounded-md bg-accent-100 px-2 py-1 text-xs font-bold text-accent-700">Bengkel minta jemput · {fmtRelative(w.pickupRequestedAt!, now)}</p>}
            <p className="flex items-center gap-1 text-[11px] text-slate-500">
              <Clock size={11} />
              {w.tier === 'iot'
                ? w.online
                  ? `Sensor · update ${fmtRelative(row.updatedAt, now)}`
                  : `Sensor offline sejak ${fmtRelative(row.updatedAt, now)}`
                : `Estimasi · ${w.lastReport.source === 'pickup' ? 'dikosongkan' : 'lapor'} ${fmtRelative(row.updatedAt, now)}`}
            </p>
          </div>
        </div>
        {w.tier === 'iot' && sensor ? (
          <dl className="grid grid-cols-3 gap-2 border-t border-slate-100 p-3 text-center text-xs">
            <div className="rounded-lg bg-slate-50 p-2">
              <dt className="flex items-center justify-center gap-1 text-slate-600">
                <Ruler size={12} /> distance_cm
              </dt>
              <dd className="font-mono font-bold">{sensor.distanceCm.toFixed(1)}</dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <dt className="text-slate-600">Tinggi oli</dt>
              <dd className="font-mono">
                {levelCmFromDistance(sensor.distanceCm, w.drum).toFixed(1)} / {w.drum.heightCm} cm
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <dt className="text-slate-600">Ambang</dt>
              <dd className="font-mono">
                {fmtL(row.thrL)} ({row.thrPct}%)
              </dd>
            </div>
          </dl>
        ) : (
          <dl className="grid grid-cols-3 gap-2 border-t border-slate-100 p-3 text-center text-xs">
            <div className="rounded-lg bg-slate-50 p-2">
              <dt className="text-slate-600">Laporan terakhir</dt>
              <dd className="font-bold">{w.lastReport.source === 'pickup' ? 'Dikosongkan' : fmtL(w.lastReport.liters)}</dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <dt className="text-slate-600">Laju estimasi</dt>
              <dd className="font-bold">±{w.dailyL.toLocaleString('id-ID')} L/hari</dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <dt className="text-slate-600">Kepastian</dt>
              <dd className="font-bold capitalize">{row.confidence}</dd>
            </div>
          </dl>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {role === 'collector' && (
          <Link to={`/app/serah-terima?bengkel=${w.id}`} className="btn-primary">
            <ClipboardCheck size={16} /> Serah terima
          </Link>
        )}
        <button className={inRoute || role === 'collector' ? 'btn-secondary' : 'btn-primary'} onClick={() => toggleRoute(w.id)}>
          {inRoute ? <Check size={16} /> : <Plus size={16} />} {inRoute ? 'Sudah di rute' : 'Tambah ke rute'}
        </button>
        <a className="btn-secondary" href={`https://wa.me/${w.phone}?text=${waText}`} target="_blank" rel="noreferrer">
          <MessageCircle size={16} /> WhatsApp bengkel
        </a>
        <button className="btn-secondary" onClick={() => fillNow(w.id)} title="Simulasi: isi drum sampai melewati ambang">
          <Zap size={16} /> Isi drum (simulasi)
        </button>
      </div>

      {w.tier === 'iot' && (
        <>
          <SectionTitle right={<ProBadge />}>Prediksi penuh</SectionTitle>
          <ProGate compact title="Prediksi drum penuh" desc="Rencanakan jemput sebelum drum meluap.">
            <PredictionCard workshopId={w.id} />
          </ProGate>
          <SectionTitle>Riwayat isi 14 hari (sensor)</SectionTitle>
          <FillChart workshopId={w.id} />
          {role === 'aggregator' && (
            <>
              <SectionTitle>Ambang notifikasi</SectionTitle>
              <ThresholdEditor workshopId={w.id} />
            </>
          )}
        </>
      )}

      <SectionTitle>Serah terima terakhir</SectionTitle>
      {recent.length === 0 ? (
        <p className="card p-4 text-sm text-slate-600">Belum ada serah terima.</p>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {recent.map((p) => (
            <li key={p.id}>
              <Link to={`/app/bukti/${p.id}`} className="flex justify-between gap-3 px-3 py-2.5 text-sm">
                <span>
                  <span className="block font-semibold">{fmtDateTime(p.createdAt)}</span>
                  <span className="text-xs text-slate-600">{p.depositId ? 'Sudah sampai pengumpul berizin' : 'Masih di pengepul'}</span>
                </span>
                <b>{fmtL(p.volumeL)}</b>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ThresholdEditor({ workshopId }: { workshopId: string }) {
  const w = useApp((s) => s.workshops.find((x) => x.id === workshopId));
  const setThreshold = useApp((s) => s.setThreshold);
  const [unit, setUnit] = useState<'pct' | 'l'>('pct');
  if (!w) return null;
  const cur = w.thresholdPct ?? 80;
  const cap = w.drum.capacityL;
  const value = unit === 'pct' ? cur : Math.round((cur / 100) * cap);
  const set = (v: number) => {
    const p = unit === 'pct' ? v : (v / cap) * 100;
    setThreshold(workshopId, Math.round(Math.min(98, Math.max(30, p))));
  };
  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold">
          Notifikasi saat isi ≥ <span className="text-brand-700">{unit === 'pct' ? `${cur}%` : `${value} L`}</span>
        </p>
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold" role="group" aria-label="Satuan ambang">
          {(['pct', 'l'] as const).map((u) => (
            <button key={u} aria-pressed={unit === u} onClick={() => setUnit(u)} className={`min-h-8 rounded-md px-3 ${unit === u ? 'bg-white shadow' : 'text-slate-600'}`}>
              {u === 'pct' ? '%' : 'Liter'}
            </button>
          ))}
        </div>
      </div>
      <input
        type="range"
        min={unit === 'pct' ? 30 : Math.round(cap * 0.3)}
        max={unit === 'pct' ? 98 : Math.round(cap * 0.98)}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
        className="w-full accent-[#0B2A66]"
        aria-label="Ambang notifikasi"
      />
      <div className="mt-2 flex items-center gap-2">
        <input type="number" className="input w-28" value={value} onChange={(e) => set(Number(e.target.value))} aria-label="Nilai ambang" />
        <span className="text-sm text-slate-600">{unit === 'pct' ? '%' : `L dari ${cap} L`}</span>
        {w.thresholdPct != null && (
          <button className="btn-ghost ml-auto" onClick={() => setThreshold(workshopId, null)}>
            Kembalikan 80%
          </button>
        )}
      </div>
    </div>
  );
}
