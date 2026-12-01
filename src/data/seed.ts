import type {
  Aggregator,
  AppNotification,
  Collector,
  Deposit,
  HistoryPoint,
  Kabupaten,
  OilType,
  Pickup,
  SensorState,
  Tier,
  Workshop,
} from '../lib/types';
import { distanceFromLiters, drumSpecFor } from '../lib/volume';
import { fillRateLph, mulberry32 } from '../lib/misc';
import { nearestFraction } from '../lib/estimate';
import { quarterDeadline } from '../lib/b3report';

/** SEMUA nama di bawah ini FIKTIF, dibuat untuk demo. */

export const SPONSOR_NAME = 'Pelumas Arunika (Fiktif)';

export const COLLECTORS: Collector[] = [
  { id: 'pg-1', name: 'Pengepul Barokah Jaya (Demo)', owner: 'Pak Sutrisno (fiktif)', phone: '6281200002001', vehicle: 'Pick-up bak terbuka', capacityL: 600, baseLabel: 'Sewon, Bantul', lat: -7.8455, lng: 110.3668 },
  { id: 'pg-2', name: 'Pengepul Motor Kota Lestari (Demo)', owner: 'Mas Andi (fiktif)', phone: '6281200002002', vehicle: 'Motor + jeriken', capacityL: 120, baseLabel: 'Umbulharjo, Kota Yogyakarta', lat: -7.8065, lng: 110.3812 },
  { id: 'pg-3', name: 'UD Mitra Oli Sleman (Demo)', owner: 'Bu Ratna (fiktif)', phone: '6281200002003', vehicle: 'Pick-up box', capacityL: 800, baseLabel: 'Mlati, Sleman', lat: -7.7505, lng: 110.3468 },
];

/** Pengepul yang sengaja dibuat punya selisih ±25% (untuk demo "Potensi kebocoran"). */
export const LEAKY_COLLECTOR = 'pg-3';

interface WsDef {
  name: string;
  address: string;
  kab: Kabupaten;
  lat: number;
  lng: number;
  tier: Tier;
  oil: OilType;
  dailyL: number;
  startPct: number;
  collector: string;
  online?: boolean;
  requested?: boolean;
}

const DEFS: WsDef[] = [
  // --- bengkel kecil (QR saja), drum 100 L, ±175 L/bulan ---
  { name: 'Bengkel Sinar Busi', address: 'Jl. Kusumanegara, Umbulharjo', kab: 'Kota Yogyakarta', lat: -7.8013, lng: 110.3897, tier: 'qr', oil: 'motor', dailyL: 6.2, startPct: 88, collector: 'pg-2', requested: true },
  { name: 'Bengkel Roda Tugu', address: 'Jl. Diponegoro, Jetis', kab: 'Kota Yogyakarta', lat: -7.7829, lng: 110.3618, tier: 'qr', oil: 'motor', dailyL: 5.4, startPct: 52, collector: 'pg-2' },
  { name: 'Bengkel Piston Mantrijeron', address: 'Jl. Parangtritis, Mantrijeron', kab: 'Kota Yogyakarta', lat: -7.8187, lng: 110.3629, tier: 'qr', oil: 'motor', dailyL: 6.8, startPct: 81, collector: 'pg-2' },
  { name: 'Bengkel Kampas Kotagede', address: 'Jl. Gedongkuning, Kotagede', kab: 'Kota Yogyakarta', lat: -7.8171, lng: 110.3993, tier: 'qr', oil: 'campur', dailyL: 4.6, startPct: 27, collector: 'pg-2' },
  { name: 'Bengkel Gear Kaliurang', address: 'Jl. Kaliurang km 7, Ngaglik', kab: 'Sleman', lat: -7.7382, lng: 110.3961, tier: 'qr', oil: 'motor', dailyL: 6.0, startPct: 90, collector: 'pg-3' },
  { name: 'Bengkel Rantai Godean', address: 'Jl. Godean km 5, Godean', kab: 'Sleman', lat: -7.7788, lng: 110.3152, tier: 'qr', oil: 'motor', dailyL: 5.1, startPct: 64, collector: 'pg-3' },
  { name: 'Bengkel Oli Seturan', address: 'Jl. Seturan Raya, Depok', kab: 'Sleman', lat: -7.7679, lng: 110.4102, tier: 'qr', oil: 'motor', dailyL: 7.3, startPct: 42, collector: 'pg-3' },
  { name: 'Bengkel Kopling Gamping', address: 'Jl. Wates km 4, Gamping', kab: 'Sleman', lat: -7.8003, lng: 110.3246, tier: 'qr', oil: 'campur', dailyL: 5.6, startPct: 12, collector: 'pg-3' },
  { name: 'Bengkel Velg Kalasan', address: 'Jl. Solo km 12, Kalasan', kab: 'Sleman', lat: -7.7718, lng: 110.4702, tier: 'qr', oil: 'motor', dailyL: 4.9, startPct: 73, collector: 'pg-3' },
  { name: 'Bengkel Aki Sewon', address: 'Jl. Parangtritis km 5, Sewon', kab: 'Bantul', lat: -7.8437, lng: 110.3604, tier: 'qr', oil: 'motor', dailyL: 5.9, startPct: 84, collector: 'pg-1' },
  { name: 'Bengkel Shock Kasihan', address: 'Jl. Bantul km 6, Kasihan', kab: 'Bantul', lat: -7.8462, lng: 110.3418, tier: 'qr', oil: 'motor', dailyL: 5.2, startPct: 47, collector: 'pg-1' },
  { name: 'Bengkel Karbu Banguntapan', address: 'Jl. Imogiri Timur, Banguntapan', kab: 'Bantul', lat: -7.8421, lng: 110.3923, tier: 'qr', oil: 'motor', dailyL: 6.4, startPct: 58, collector: 'pg-1' },
  { name: 'Bengkel Spion Jetis', address: 'Jl. Samas, Jetis', kab: 'Bantul', lat: -7.8979, lng: 110.3561, tier: 'qr', oil: 'motor', dailyL: 4.4, startPct: 6, collector: 'pg-1' },
  // --- bengkel besar (QR + sensor IoT), drum 200 L, ±600–800 L/bulan ---
  { name: 'Bengkel Mobil Prima Service', address: 'Jl. Magelang km 6, Mlati', kab: 'Sleman', lat: -7.7521, lng: 110.3612, tier: 'iot', oil: 'mobil', dailyL: 26, startPct: 86, collector: 'pg-3' },
  { name: 'Bengkel Resmi Sentosa Motor', address: 'Jl. Laksda Adisucipto, Depok', kab: 'Sleman', lat: -7.7832, lng: 110.4181, tier: 'iot', oil: 'motor', dailyL: 24, startPct: 61, collector: 'pg-3', online: false },
  { name: 'Bengkel Truk Andalan', address: 'Jl. Ring Road Selatan, Banguntapan', kab: 'Bantul', lat: -7.8331, lng: 110.4049, tier: 'iot', oil: 'mobil', dailyL: 23, startPct: 69, collector: 'pg-1' },
  { name: 'Bengkel Mobil Wijaya Bantul', address: 'Jl. Bantul km 10, Bantul', kab: 'Bantul', lat: -7.8878, lng: 110.3302, tier: 'iot', oil: 'mobil', dailyL: 21, startPct: 38, collector: 'pg-1' },
  { name: 'Bengkel Motor Ngabean Jaya', address: 'Jl. KH Ahmad Dahlan, Ngampilan', kab: 'Kota Yogyakarta', lat: -7.8012, lng: 110.3571, tier: 'iot', oil: 'motor', dailyL: 22, startPct: 82, collector: 'pg-1' },
];

export interface SeedData {
  aggregator: Aggregator;
  collectors: Collector[];
  workshops: Workshop[];
  sensors: Record<string, SensorState>;
  history: Record<string, HistoryPoint[]>;
  pickups: Pickup[];
  deposits: Deposit[];
  notifications: AppNotification[];
  now: number;
}

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const HISTORY_DAYS = 90;
const SENSOR_DAYS = 14;

const stamp = (t: number) => new Date(t).toISOString().slice(2, 10).replace(/-/g, '');

export function createSeed(now = Date.now()): SeedData {
  const rnd = mulberry32(20261201);
  const nowHour = Math.floor(now / HOUR) * HOUR;
  const workshops: Workshop[] = [];
  const sensors: Record<string, SensorState> = {};
  const history: Record<string, HistoryPoint[]> = {};
  const pickups: Pickup[] = [];
  let seq = 1;

  DEFS.forEach((d, i) => {
    const id = `bk-${String(i + 1).padStart(2, '0')}`;
    const cap = d.tier === 'iot' ? 200 : 100;
    const drum = drumSpecFor(cap);

    // Jalan mundur dari isi sekarang. Saat hampir kosong → berarti baru saja dijemput.
    const levels: HistoryPoint[] = [];
    let level = (d.startPct / 100) * cap;
    let lastPickupT: number | null = null;
    for (let h = 0; h <= HISTORY_DAYS * 24; h++) {
      const t = nowHour - h * HOUR;
      if (h <= SENSOR_DAYS * 24) levels.push({ t, l: Math.round(level * 10) / 10 });
      level -= fillRateLph(d.dailyL, t - HOUR / 2) * (0.6 + rnd() * 0.8);
      if (level < 1) {
        const before = cap * (d.tier === 'iot' ? 0.82 + rnd() * 0.13 : 0.78 + rnd() * 0.2);
        const pickT = t - HOUR + Math.floor(rnd() * 50) * 60000;
        if (lastPickupT === null) lastPickupT = pickT;
        pickups.push({
          id: `ST-${stamp(pickT)}-${String(seq++).padStart(4, '0')}`,
          createdAt: pickT,
          workshopId: id,
          workshopName: d.name,
          collectorId: d.collector,
          volumeL: Math.round(before - Math.max(0, level)),
          oilType: d.oil,
          note: '',
          depositId: null,
        });
        level = before;
      }
    }
    levels.reverse();

    // Laporan manual terakhir (bengkel QR): 0,5–5 hari lalu, dibulatkan ke ¼ / ½ / ¾ / penuh.
    let reportT = nowHour - Math.round((12 + rnd() * 108)) * HOUR;
    if (d.requested) reportT = nowHour - 5 * HOUR;
    let lastReport: Workshop['lastReport'];
    if (lastPickupT !== null && lastPickupT > reportT) {
      lastReport = { t: lastPickupT, liters: 1, source: 'pickup' };
    } else {
      const at = levels.find((p) => p.t >= reportT) ?? levels[levels.length - 1];
      lastReport = { t: reportT, liters: nearestFraction(at.l, cap) * cap, source: 'report' };
      if (d.requested) lastReport.liters = cap;
    }

    const ws: Workshop = {
      id,
      name: d.name,
      address: d.address,
      kabupaten: d.kab,
      lat: d.lat,
      lng: d.lng,
      phone: `62812000030${String(i + 1).padStart(2, '0')}`,
      tier: d.tier,
      drum,
      oilType: d.oil,
      drumCode: `OIL-YK-${String(i + 1).padStart(3, '0')}`,
      online: d.tier === 'iot' ? d.online ?? true : false,
      dailyL: d.dailyL,
      thresholdPct: null,
      collectorId: d.collector,
      lastReport,
      pickupRequestedAt: d.requested ? nowHour - 4 * HOUR : null,
    };
    workshops.push(ws);

    if (d.tier === 'iot') {
      const offlineSince = ws.online ? null : nowHour - 30 * HOUR;
      history[id] = offlineSince ? levels.filter((p) => p.t <= offlineSince) : levels;
      const last = history[id][history[id].length - 1];
      sensors[id] = { liters: last.l, distanceCm: distanceFromLiters(last.l, drum), updatedAt: offlineSince ?? now };
    }
  });

  // Setoran mingguan pengepul → pengumpul berizin. Pickup 3 hari terakhir belum disetor.
  const deposits: Deposit[] = [];
  const firstWeek = nowHour - HISTORY_DAYS * DAY;
  for (const c of COLLECTORS) {
    const own = pickups.filter((p) => p.collectorId === c.id).sort((a, b) => a.createdAt - b.createdAt);
    for (let wStart = firstWeek; wStart < now - 3 * DAY; wStart += 7 * DAY) {
      const wEnd = Math.min(wStart + 7 * DAY, now - 3 * DAY);
      const batch = own.filter((p) => p.createdAt >= wStart && p.createdAt < wEnd);
      if (!batch.length) continue;
      const declaredL = batch.reduce((a, p) => a + p.volumeL, 0);
      const factor = c.id === LEAKY_COLLECTOR ? 0.72 + rnd() * 0.06 : 0.965 + rnd() * 0.03;
      const t = wEnd + 6 * HOUR;
      const dep: Deposit = {
        id: `SR-${stamp(t)}-${c.id.toUpperCase()}`,
        createdAt: t,
        collectorId: c.id,
        pickupIds: batch.map((p) => p.id),
        declaredL,
        receivedL: Math.round(declaredL * factor),
        note: c.id === LEAKY_COLLECTOR ? '' : 'Selisih wajar (air/endapan).',
      };
      deposits.push(dep);
      for (const p of batch) p.depositId = dep.id;
    }
  }

  pickups.sort((a, b) => b.createdAt - a.createdAt);
  deposits.sort((a, b) => b.createdAt - a.createdAt);

  const aggregator: Aggregator = {
    name: 'PT Daur Oli Nusantara (Demo)',
    license: 'Izin pengumpulan limbah B3 No. DEMO-0000/2026 (fiktif)',
    baseLabel: 'Kawasan Industri Sentra Mandiri (fiktif), Piyungan',
    lat: -7.8622,
    lng: 110.4748,
    trialEndsAt: now + 47 * DAY,
  };

  const requested = workshops.find((w) => w.pickupRequestedAt);
  const offline = workshops.find((w) => w.tier === 'iot' && !w.online);
  const leaky = COLLECTORS.find((c) => c.id === LEAKY_COLLECTOR)!;
  const dl = quarterDeadline(now);
  const notifications: AppNotification[] = [];
  const push = (n: Omit<AppNotification, 'id' | 'read'>) => notifications.push({ ...n, id: `N-seed-${notifications.length}`, read: false });
  if (requested)
    push({ createdAt: requested.pickupRequestedAt!, kind: 'request', message: `${requested.name} minta jemput — drum dilaporkan penuh.`, href: `/app/bengkel/${requested.id}`, audience: ['aggregator', 'collector'] });
  push({ createdAt: now - 26 * HOUR, kind: 'leak', message: `Potensi kebocoran: ${leaky.name} menyetor ±25% lebih sedikit dari yang diambil.`, href: `/app/neraca/${leaky.id}`, audience: ['aggregator'] });
  if (offline)
    push({ createdAt: now - 30 * HOUR, kind: 'offline', message: `Sensor ${offline.name} offline sejak 30 jam lalu.`, href: `/app/bengkel/${offline.id}`, audience: ['aggregator', 'workshop-iot'] });
  push({ createdAt: now - 2 * HOUR, kind: 'b3', message: `Batas laporan limbah B3 ${dl.quarter.label}: ${dl.daysLeft} hari lagi.`, href: '/app/laporan', audience: ['workshop-iot'] });

  return { aggregator, collectors: COLLECTORS, workshops, sensors, history, pickups, deposits, notifications, now };
}
