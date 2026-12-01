import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, BellRing, CalendarClock, CheckCircle2, ChevronRight, FileText, MessageCircle, QrCode, Ruler, ShieldCheck, Truck } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useWorkshopRows } from '../store/derived';
import { REPORT_FRACTIONS } from '../lib/estimate';
import { quarterDeadline } from '../lib/b3report';
import { estimateMinutes, routeLength } from '../lib/route';
import { fmtDateTime, fmtL, fmtPct, fmtRelative } from '../lib/format';
import { DrumIllustration, Note, SectionTitle, StatusBadge, TierBadge } from '../components/ui';
import { FillChart, PredictionCard } from '../components/SensorParts';
import type { Tier } from '../lib/types';

export function useActiveWorkshopId(): string {
  const role = useApp((s) => s.role);
  const qr = useApp((s) => s.activeQrId);
  const iot = useApp((s) => s.activeIotId);
  const workshops = useApp((s) => s.workshops);
  const tier: Tier = role === 'workshop-iot' ? 'iot' : 'qr';
  const id = tier === 'iot' ? iot : qr;
  const cur = workshops.find((w) => w.id === id);
  if (cur?.enrolled) return id;
  // bengkel terpilih sedang nonaktif (mis. paket pengepul turun ke Basic) → pakai bengkel aktif pertama
  return (workshops.find((w) => w.tier === tier && w.enrolled && (tier === 'qr' || w.online)) ?? workshops.find((w) => w.tier === tier && w.enrolled))?.id ?? id;
}

export function WorkshopPicker() {
  const role = useApp((s) => s.role);
  const tier: Tier = role === 'workshop-iot' ? 'iot' : 'qr';
  const workshops = useApp((s) => s.workshops);
  const id = useActiveWorkshopId();
  const set = useApp((s) => s.setActiveWorkshop);
  return (
    <div className="no-print">
      <label className="label" htmlFor="ws-pick">Masuk sebagai bengkel (demo)</label>
      <select id="ws-pick" className="input" value={id} onChange={(e) => set(e.target.value)}>
        {workshops
          .filter((w) => w.tier === tier && w.enrolled)
          .map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
      </select>
    </div>
  );
}

export default function WorkshopHome() {
  const id = useActiveWorkshopId();
  const row = useWorkshopRows().find((r) => r.w.id === id);
  const now = useApp((s) => s.sim.now);
  const workshops = useApp((s) => s.workshops);
  const schedules = useApp((s) => s.schedules);
  const pickups = useApp((s) => s.pickups);
  const reportFill = useApp((s) => s.reportFill);
  const requestPickup = useApp((s) => s.requestPickup);
  const [sent, setSent] = useState<string | null>(null);
  const mine = useMemo(() => pickups.filter((p) => p.workshopId === id).slice(0, 4), [pickups, id]);

  if (!row) return null;
  const { w, collector, sensor } = row;

  // jadwal jemput: cari bengkel ini di rute yang ditugaskan ke pengepulnya
  let eta: { trip: number; stop: number; at: number } | null = null;
  const sched = schedules[w.collectorId];
  if (sched && collector) {
    sched.trips.forEach((trip, ti) => {
      const idx = trip.indexOf(id);
      if (idx < 0) return;
      const pts = trip.slice(0, idx + 1).flatMap((x) => workshops.filter((ww) => ww.id === x));
      eta = { trip: ti + 1, stop: idx + 1, at: sched.createdAt + 30 * 60000 + estimateMinutes(routeLength(collector, pts, false), idx) * 60000 };
    });
  }
  const next = eta as { trip: number; stop: number; at: number } | null;
  const canRequest = row.pct >= row.thrPct || (w.tier === 'qr' && w.lastReport.source === 'report' && w.lastReport.liters >= w.drum.capacityL);
  const dl = quarterDeadline(now);

  return (
    <div>
      <WorkshopPicker />
      <h1 className="mt-4 flex flex-wrap items-center gap-2 text-xl font-bold">
        {w.name} <TierBadge tier={w.tier} />
      </h1>
      <p className="text-sm text-slate-600">
        {w.address}, {w.kabupaten} · drum {w.drumCode}
      </p>

      <div className="card mt-3">
        <div className="flex items-center gap-4 p-4">
          <DrumIllustration pct={row.pct} status={row.status} distanceCm={w.tier === 'iot' ? sensor?.distanceCm : undefined} />
          <div className="min-w-0 space-y-2">
            <StatusBadge status={row.status} />
            <p className="font-display text-3xl font-bold leading-none">
              {row.estimated && <span className="text-lg text-slate-500">± </span>}
              {fmtL(row.liters)}
            </p>
            <p className="text-sm text-slate-600">
              dari {w.drum.capacityL} L ({fmtPct(row.pct)})
            </p>
            <p className="text-xs text-slate-500">
              {w.tier === 'iot'
                ? w.online
                  ? `Otomatis dari sensor · ${fmtRelative(row.updatedAt, now)}`
                  : 'Sensor offline — hubungi pengepul'
                : `Estimasi dari laporan ${fmtRelative(w.lastReport.t, now)}`}
            </p>
          </div>
        </div>
        {w.tier === 'iot' && sensor && (
          <p className="flex items-center gap-2 border-t border-slate-100 px-4 py-2 text-xs text-slate-600">
            <Ruler size={14} /> Sensor ultrasonik: jarak ke permukaan oli <b className="font-mono">{sensor.distanceCm.toFixed(1)} cm</b> → {fmtL(sensor.liters)}
          </p>
        )}
      </div>

      {w.tier === 'qr' && (
        <>
          <SectionTitle>
            <span className="flex items-center gap-2">
              <QrCode size={16} className="text-brand-700" /> Lapor isi drum
            </span>
          </SectionTitle>
          <p className="-mt-1 mb-2 text-xs text-slate-600">Di lapangan: scan stiker QR di drum, lalu pilih isinya. Tidak perlu aplikasi khusus.</p>
          <div className="grid grid-cols-4 gap-2">
            {REPORT_FRACTIONS.map(({ f, label }) => (
              <button
                key={label}
                onClick={() => {
                  reportFill(w.id, f);
                  setSent(label);
                }}
                className={`btn min-h-16 flex-col gap-0 border text-lg font-bold ${f === 1 ? 'border-red-300 bg-red-50 text-red-800' : 'border-slate-300 bg-white text-slate-800'}`}
              >
                {label}
                <span className="text-[11px] font-medium">{Math.round(f * w.drum.capacityL)} L</span>
              </button>
            ))}
          </div>
          {sent && (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-ok-800">
              <CheckCircle2 size={16} /> Laporan "{sent}" terkirim ke pengepul & pengumpul.
            </p>
          )}
        </>
      )}

      <div className="mt-4">
        {row.requested ? (
          <Note tone="ok">
            <p className="flex items-center gap-2 font-bold">
              <BellRing size={16} /> Permintaan jemput terkirim {fmtRelative(w.pickupRequestedAt!, now)}
            </p>
            <p className="mt-1">{collector?.name} sudah menerima notifikasi.</p>
          </Note>
        ) : canRequest ? (
          <button className="btn-warn min-h-14 w-full text-base" onClick={() => requestPickup(w.id)}>
            <BellRing size={20} /> Minta jemput
          </button>
        ) : (
          <p className="text-center text-xs text-slate-500">Tombol "Minta jemput" muncul saat drum mencapai {row.thrPct}% atau dilaporkan penuh.</p>
        )}
      </div>

      <SectionTitle>Pengepul resmi bengkel Anda</SectionTitle>
      {collector && (
        <div className="card p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white">
              <Truck size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{collector.name}</p>
              <p className="text-xs text-slate-600">
                {collector.owner} · {collector.vehicle}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-ok-50 px-1.5 py-0.5 text-[11px] font-bold text-ok-800">
                <BadgeCheck size={12} /> Mitra terverifikasi pengumpul berizin
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm">
            <CalendarClock size={18} className="mt-0.5 shrink-0 text-brand-700" />
            {next ? (
              <p>
                <b>Jadwal jemput: {fmtDateTime(next.at)}</b>
                <span className="block text-xs text-slate-600">
                  Trip {next.trip}, stop ke-{next.stop}. Siapkan drum agar mudah dijangkau.
                </span>
              </p>
            ) : (
              <p className="text-slate-700">
                Belum ada jadwal. Pengepul otomatis dinotifikasi saat drum mencapai {row.thrPct}% atau saat Anda menekan "Minta jemput".
              </p>
            )}
          </div>
          <a className="btn-secondary mt-3 w-full" href={`https://wa.me/${collector.phone}`} target="_blank" rel="noreferrer">
            <MessageCircle size={16} /> Hubungi pengepul
          </a>
        </div>
      )}

      {w.tier === 'iot' && (
        <>
          <Link to="/app/laporan" className="card mt-4 flex items-center gap-3 border-accent-500 p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-500 text-slate-900">
              <FileText size={20} />
            </span>
            <span className="flex-1 text-sm">
              <b className="block">Laporan limbah B3 otomatis</b>
              <span className="text-xs text-slate-700">
                Batas lapor {dl.quarter.label}: <b>{dl.daysLeft} hari lagi</b>
              </span>
            </span>
            <ChevronRight size={18} className="text-slate-400" />
          </Link>
          <SectionTitle>Prediksi penuh</SectionTitle>
          <PredictionCard workshopId={w.id} />
          <SectionTitle>Riwayat isi 14 hari</SectionTitle>
          <FillChart workshopId={w.id} />
        </>
      )}

      <SectionTitle right={<Link to="/app/riwayat" className="text-xs font-semibold text-brand-700 underline">Semua</Link>}>Bukti serah terima resmi</SectionTitle>
      {mine.length === 0 ? (
        <p className="card p-4 text-sm text-slate-600">Belum ada serah terima.</p>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {mine.map((p) => (
            <li key={p.id}>
              <Link to={`/app/bukti/${p.id}`} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <ShieldCheck size={18} className="shrink-0 text-ok-500" />
                <span className="flex-1">
                  <span className="block font-semibold">{fmtL(p.volumeL)} · {fmtDateTime(p.createdAt)}</span>
                  <span className="text-xs text-slate-500">{p.id}</span>
                </span>
                <ChevronRight size={16} className="text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
