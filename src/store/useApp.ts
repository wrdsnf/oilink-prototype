import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Aggregator,
  AppNotification,
  Collector,
  Deposit,
  HistoryPoint,
  Install,
  Kabupaten,
  NotifKind,
  OilType,
  Pickup,
  Role,
  Schedule,
  SensorState,
  Workshop,
} from '../lib/types';
import { DEFAULT_THRESHOLD_PCT, distanceFromLiters, drumSpecFor, litersFromDistance, pct } from '../lib/volume';
import { estimateLiters } from '../lib/estimate';
import { checkDeposit } from '../lib/ledger';
import { canAddWorkshop, PRICING, type PlanId } from '../lib/pricing';
import { uid } from '../lib/misc';
import { createSeed, LEAKY_COLLECTOR, SUBSCRIBER_ID } from '../data/seed';
import type { SensorReading } from '../data/sensorSource';
import { showBrowserNotification } from './notify';

const HOUR = 3600_000;
const HISTORY_MS = 14 * 24 * HOUR;
export const STORE_VERSION = 3;

export interface SimState {
  running: boolean;
  speed: number;
  now: number;
}

interface Data {
  role: Role;
  /** Paket langganan pengepul demo (pelanggan yang membayar). */
  plan: PlanId;
  subscriptionStart: number;
  /** Biaya pemasangan bengkel baru yang sudah ditagihkan. */
  installs: Install[];
  /** Pengepul yang sedang dipakai di mode "Pengepul lokal". */
  activeCollectorId: string;
  /** Bengkel yang sedang dipakai di mode bengkel kecil / besar. */
  activeQrId: string;
  activeIotId: string;
  aggregator: Aggregator;
  collectors: Collector[];
  workshops: Workshop[];
  /** Hanya bengkel IoT. */
  sensors: Record<string, SensorState>;
  history: Record<string, HistoryPoint[]>;
  pickups: Pickup[];
  deposits: Deposit[];
  notifications: AppNotification[];
  /** Bengkel yang sudah dinotifikasi (di atas ambang) supaya tidak berulang. */
  alerted: Record<string, boolean>;
  sim: SimState;
  routeSelection: string[];
  /** Rute yang ditugaskan ke pengepul. */
  schedules: Record<string, Schedule>;
}

interface Actions {
  setRole: (role: Role) => void;
  setPlan: (plan: PlanId) => void;
  addWorkshop: (w: NewWorkshop) => { ok: true; id: string } | { ok: false; reason: 'limit' };
  setActiveCollector: (id: string) => void;
  setActiveWorkshop: (id: string) => void;
  ingest: (readings: SensorReading[], clock: number) => void;
  fillNow: (workshopId: string) => void;
  setOnline: (workshopId: string, online: boolean) => void;
  setThreshold: (workshopId: string, pctValue: number | null) => void;
  reportFill: (workshopId: string, fraction: number) => void;
  requestPickup: (workshopId: string) => void;
  toggleRoute: (workshopId: string) => void;
  setRouteSelection: (ids: string[]) => void;
  setSchedule: (collectorId: string, s: Schedule | null) => void;
  addPickup: (p: { workshopId: string; collectorId: string; volumeL: number; oilType: OilType; note: string }) => string;
  addDeposit: (d: { collectorId: string; pickupIds: string[]; receivedL: number; note: string }) => string;
  simulateLeak: (collectorId: string) => string | null;
  markAllRead: () => void;
  clearNotifications: () => void;
  setSim: (s: Partial<SimState>) => void;
  reset: () => void;
}

export type AppState = Data & Actions;

export interface NewWorkshop {
  name: string;
  address: string;
  kabupaten: Kabupaten;
  lat: number;
  lng: number;
  capacityL: 100 | 200;
  oilType: OilType;
  sensor: boolean;
  dailyL: number;
}

/** Bengkel aktif milik pengepul demo (dasar perhitungan kuota & tagihan). */
export function subscriberWorkshops(workshops: Workshop[]): Workshop[] {
  return workshops.filter((w) => w.collectorId === SUBSCRIBER_ID && w.enrolled);
}

/** Atur ulang bengkel aktif pengepul demo sesuai paket (Basic = 5 bengkel set Basic, Pro = semua). */
function enrollFor(plan: PlanId, workshops: Workshop[]): Workshop[] {
  return workshops.map((w) => (w.collectorId !== SUBSCRIBER_ID ? w : { ...w, enrolled: plan === 'pro' ? true : w.basicSet }));
}

/** Isi drum saat ini: sensor untuk bengkel IoT, estimasi dari laporan untuk bengkel QR. */
export function litersOf(w: Workshop, sensors: Record<string, SensorState>, now: number): number {
  if (w.tier === 'iot' && sensors[w.id]) return sensors[w.id].liters;
  return estimateLiters(w.lastReport, w.dailyL, w.drum.capacityL, now);
}

export function thresholdPctOf(w: Workshop): number {
  return w.thresholdPct ?? DEFAULT_THRESHOLD_PCT;
}

function initialData(): Data {
  const seed = createSeed();
  const alerted: Record<string, boolean> = {};
  for (const w of seed.workshops) {
    alerted[w.id] = pct(litersOf(w, seed.sensors, seed.now), w.drum.capacityL) >= thresholdPctOf(w);
  }
  return {
    role: 'collector',
    plan: 'basic',
    subscriptionStart: seed.now - 75 * 24 * HOUR,
    installs: [],
    activeCollectorId: SUBSCRIBER_ID,
    activeQrId: seed.workshops.find((w) => w.tier === 'qr' && w.pickupRequestedAt === null)!.id,
    activeIotId: seed.workshops.find((w) => w.tier === 'iot' && w.online)!.id,
    aggregator: seed.aggregator,
    collectors: seed.collectors,
    workshops: seed.workshops,
    sensors: seed.sensors,
    history: seed.history,
    pickups: seed.pickups,
    deposits: seed.deposits,
    notifications: seed.notifications,
    alerted,
    sim: { running: true, speed: 1, now: seed.now },
    routeSelection: [],
    schedules: {},
  };
}

function appendHistory(hist: HistoryPoint[] | undefined, t: number, l: number, force = false): HistoryPoint[] {
  const h = hist ?? [];
  const last = h[h.length - 1];
  if (!force && last && t - last.t < HOUR) return h;
  const next = [...h, { t, l: Math.round(l * 10) / 10 }];
  const cutoff = t - HISTORY_MS;
  let start = 0;
  while (start < next.length && next[start].t < cutoff) start++;
  return start ? next.slice(start) : next;
}

function makeNotif(kind: NotifKind, createdAt: number, message: string, href: string, audience: Role[]): AppNotification {
  showBrowserNotification('OILINK', message);
  return { id: uid('N'), createdAt, kind, message, href, audience, read: false };
}

/** Cek drum yang baru saja melewati ambang → notifikasi untuk pengumpul & pengepul. */
function checkAlerts(state: Data, ids: string[]): Pick<Data, 'alerted' | 'notifications'> {
  let alerted = state.alerted;
  let notifications = state.notifications;
  for (const id of ids) {
    const w = state.workshops.find((x) => x.id === id);
    if (!w || !w.enrolled || (w.tier === 'iot' && !w.online)) continue;
    const l = litersOf(w, state.sensors, state.sim.now);
    const p = pct(l, w.drum.capacityL);
    const above = p >= thresholdPctOf(w);
    if (above && !alerted[id]) {
      const verb = w.tier === 'iot' ? 'terukur' : 'diperkirakan';
      notifications = [
        makeNotif('full', state.sim.now, `Drum ${w.name} ${verb} ${Math.round(l)} L (${Math.round(p)}%) — siap dijemput.`, `/app/bengkel/${id}`, ['aggregator', 'collector']),
        ...notifications,
      ].slice(0, 60);
    }
    if (above !== !!alerted[id]) alerted = { ...alerted, [id]: above };
  }
  return { alerted, notifications };
}

function dropFromSchedules(schedules: Record<string, Schedule>, workshopId: string): Record<string, Schedule> {
  const out: Record<string, Schedule> = {};
  for (const [cid, s] of Object.entries(schedules)) {
    const trips = s.trips.map((t) => t.filter((x) => x !== workshopId)).filter((t) => t.length);
    if (trips.length) out[cid] = { ...s, trips };
  }
  return out;
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialData(),

      setRole: (role) => set(role === 'collector' ? { role, activeCollectorId: SUBSCRIBER_ID } : { role }),
      setPlan: (plan) =>
        set((s) => {
          const workshops = enrollFor(plan, s.workshops);
          const active = new Set(workshops.filter((w) => w.enrolled).map((w) => w.id));
          return { plan, workshops, routeSelection: s.routeSelection.filter((id) => active.has(id)) };
        }),

      addWorkshop: (input) => {
        const s = get();
        if (!canAddWorkshop(s.plan, subscriberWorkshops(s.workshops).length)) return { ok: false, reason: 'limit' };
        const n = s.workshops.length + 1;
        const id = `bk-${String(n).padStart(2, '0')}`;
        const drum = drumSpecFor(input.capacityL);
        const tier = input.sensor && s.plan === 'pro' ? ('iot' as const) : ('qr' as const);
        const w: Workshop = {
          id,
          name: input.name,
          address: input.address,
          kabupaten: input.kabupaten,
          lat: input.lat,
          lng: input.lng,
          phone: `62812000040${String(n).padStart(2, '0')}`,
          tier,
          drum,
          oilType: input.oilType,
          drumCode: `OIL-YK-${String(n).padStart(3, '0')}`,
          online: tier === 'iot',
          dailyL: input.dailyL,
          thresholdPct: null,
          collectorId: SUBSCRIBER_ID,
          lastReport: { t: s.sim.now, liters: 0, source: 'report' },
          pickupRequestedAt: null,
          enrolled: true,
          basicSet: false,
          addedAt: s.sim.now,
        };
        set({
          workshops: [...s.workshops, w],
          sensors: tier === 'iot' ? { ...s.sensors, [id]: { liters: 0, distanceCm: distanceFromLiters(0, drum), updatedAt: s.sim.now } } : s.sensors,
          history: tier === 'iot' ? { ...s.history, [id]: [{ t: s.sim.now, l: 0 }] } : s.history,
          installs: [...s.installs, { workshopId: id, at: s.sim.now, fee: PRICING.installFeePerWorkshop }],
        });
        return { ok: true, id };
      },
      setActiveCollector: (activeCollectorId) => set({ activeCollectorId }),
      setActiveWorkshop: (id) =>
        set((s) => {
          const w = s.workshops.find((x) => x.id === id);
          if (!w) return {};
          return w.tier === 'iot' ? { activeIotId: id } : { activeQrId: id };
        }),

      ingest: (readings, clock) =>
        set((s) => {
          const sensors = { ...s.sensors };
          const history = { ...s.history };
          for (const r of readings) {
            const w = s.workshops.find((x) => x.drumCode === r.sensor_id);
            if (!w) continue;
            const liters = litersFromDistance(r.distance_cm, w.drum);
            sensors[w.id] = { distanceCm: r.distance_cm, liters, updatedAt: r.timestamp };
            history[w.id] = appendHistory(history[w.id], r.timestamp, liters);
          }
          const next = { ...s, sensors, history, sim: { ...s.sim, now: clock } };
          // semua bengkel dicek: IoT dari sensor, QR dari estimasi yang ikut bertambah seiring waktu
          return { sensors, history, sim: next.sim, ...checkAlerts(next, s.workshops.map((w) => w.id)) };
        }),

      fillNow: (workshopId) =>
        set((s) => {
          const w = s.workshops.find((x) => x.id === workshopId);
          if (!w) return {};
          const liters = Math.min(w.drum.capacityL, Math.max(((thresholdPctOf(w) + 6) / 100) * w.drum.capacityL, litersOf(w, s.sensors, s.sim.now)));
          if (w.tier === 'iot') {
            const sensors = { ...s.sensors, [workshopId]: { liters, distanceCm: distanceFromLiters(liters, w.drum), updatedAt: s.sim.now } };
            const workshops = s.workshops.map((x) => (x.id === workshopId ? { ...x, online: true } : x));
            const history = { ...s.history, [workshopId]: appendHistory(s.history[workshopId], s.sim.now, liters, true) };
            const next = { ...s, sensors, history, workshops };
            return { sensors, history, workshops, ...checkAlerts(next, [workshopId]) };
          }
          const workshops = s.workshops.map((x) => (x.id === workshopId ? { ...x, lastReport: { t: s.sim.now, liters, source: 'report' as const } } : x));
          return { workshops, ...checkAlerts({ ...s, workshops }, [workshopId]) };
        }),

      setOnline: (workshopId, online) =>
        set((s) => {
          const w = s.workshops.find((x) => x.id === workshopId);
          const workshops = s.workshops.map((x) => (x.id === workshopId ? { ...x, online } : x));
          const sensors = online && s.sensors[workshopId] ? { ...s.sensors, [workshopId]: { ...s.sensors[workshopId], updatedAt: s.sim.now } } : s.sensors;
          const notifications =
            !online && w
              ? [makeNotif('offline', s.sim.now, `Sensor ${w.name} offline — data isi drum berhenti masuk.`, `/app/bengkel/${w.id}`, ['aggregator', 'workshop-iot']), ...s.notifications]
              : s.notifications;
          return { workshops, sensors, notifications };
        }),

      setThreshold: (workshopId, pctValue) =>
        set((s) => {
          const workshops = s.workshops.map((w) => (w.id === workshopId ? { ...w, thresholdPct: pctValue } : w));
          return { workshops, ...checkAlerts({ ...s, workshops }, [workshopId]) };
        }),

      reportFill: (workshopId, fraction) =>
        set((s) => {
          const workshops = s.workshops.map((w) =>
            w.id === workshopId ? { ...w, lastReport: { t: s.sim.now, liters: fraction * w.drum.capacityL, source: 'report' as const } } : w,
          );
          // laporan bisa menurunkan estimasi → reset status alert dulu
          const alerted = { ...s.alerted, [workshopId]: false };
          return { workshops, ...checkAlerts({ ...s, workshops, alerted }, [workshopId]) };
        }),

      requestPickup: (workshopId) =>
        set((s) => {
          const w = s.workshops.find((x) => x.id === workshopId);
          if (!w) return {};
          const c = s.collectors.find((x) => x.id === w.collectorId);
          return {
            workshops: s.workshops.map((x) => (x.id === workshopId ? { ...x, pickupRequestedAt: s.sim.now } : x)),
            notifications: [
              makeNotif('request', s.sim.now, `${w.name} minta jemput (pengepul: ${c?.name ?? '-'}).`, `/app/bengkel/${w.id}`, ['aggregator', 'collector']),
              ...s.notifications,
            ],
          };
        }),

      toggleRoute: (id) =>
        set((s) => ({
          routeSelection: s.routeSelection.includes(id) ? s.routeSelection.filter((x) => x !== id) : [...s.routeSelection, id],
        })),
      setRouteSelection: (routeSelection) => set({ routeSelection }),
      setSchedule: (collectorId, schedule) =>
        set((s) => {
          const schedules = { ...s.schedules };
          if (schedule) schedules[collectorId] = schedule;
          else delete schedules[collectorId];
          return { schedules };
        }),

      addPickup: ({ workshopId, collectorId, volumeL, oilType, note }) => {
        const s = get();
        const w = s.workshops.find((x) => x.id === workshopId);
        if (!w) return '';
        const id = `ST-${new Date(s.sim.now).toISOString().slice(2, 10).replace(/-/g, '')}-${uid('').slice(-5)}`;
        const pickup: Pickup = { id, createdAt: s.sim.now, workshopId, workshopName: w.name, collectorId, volumeL, oilType, note, depositId: null };
        const current = litersOf(w, s.sensors, s.sim.now);
        // sisa di drum: bila diambil sebagian, sisanya tetap; bila diambil semua, tersisa ~0–1 L
        const liters = current - volumeL > 2 ? current - volumeL : Math.min(current, 0.3 + Math.random() * 0.7);
        const workshops = s.workshops.map((x) =>
          x.id === workshopId ? { ...x, pickupRequestedAt: null, lastReport: { t: s.sim.now, liters, source: 'pickup' as const } } : x,
        );
        set({
          pickups: [pickup, ...s.pickups],
          workshops,
          sensors:
            w.tier === 'iot'
              ? { ...s.sensors, [workshopId]: { liters, distanceCm: distanceFromLiters(liters, w.drum), updatedAt: s.sim.now } }
              : s.sensors,
          history: w.tier === 'iot' ? { ...s.history, [workshopId]: appendHistory(s.history[workshopId], s.sim.now, liters, true) } : s.history,
          alerted: { ...s.alerted, [workshopId]: false },
          routeSelection: s.routeSelection.filter((x) => x !== workshopId),
          schedules: dropFromSchedules(s.schedules, workshopId),
        });
        return id;
      },

      addDeposit: ({ collectorId, pickupIds, receivedL, note }) => {
        const s = get();
        const c = s.collectors.find((x) => x.id === collectorId);
        const ids = new Set(pickupIds);
        const declaredL = s.pickups.filter((p) => ids.has(p.id)).reduce((a, p) => a + p.volumeL, 0);
        const id = `SR-${new Date(s.sim.now).toISOString().slice(2, 10).replace(/-/g, '')}-${uid('').slice(-5)}`;
        const deposit: Deposit = { id, createdAt: s.sim.now, collectorId, pickupIds, declaredL, receivedL, note };
        const check = checkDeposit(deposit, s.pickups);
        const notifications = check.leak
          ? [
              makeNotif(
                'leak',
                s.sim.now,
                `Potensi kebocoran: setoran ${c?.name ?? collectorId} kurang ${Math.round(check.gapL)} L (${Math.round(check.gapPct)}%).`,
                `/app/neraca/${collectorId}`,
                ['aggregator'],
              ),
              ...s.notifications,
            ]
          : s.notifications;
        set({
          deposits: [deposit, ...s.deposits],
          pickups: s.pickups.map((p) => (ids.has(p.id) ? { ...p, depositId: id } : p)),
          notifications,
        });
        return id;
      },

      simulateLeak: (collectorId) => {
        const s = get();
        const pending = s.pickups.filter((p) => p.collectorId === collectorId && !p.depositId);
        if (pending.length) {
          const declared = pending.reduce((a, p) => a + p.volumeL, 0);
          return get().addDeposit({ collectorId, pickupIds: pending.map((p) => p.id), receivedL: Math.round(declared * 0.6), note: 'Simulasi kebocoran (demo).' });
        }
        // tidak ada yang pending → turunkan setoran terakhir menjadi 60%
        const last = s.deposits.find((d) => d.collectorId === collectorId);
        if (!last) return null;
        const c = s.collectors.find((x) => x.id === collectorId);
        set({
          deposits: s.deposits.map((d) => (d.id === last.id ? { ...d, receivedL: Math.round(d.declaredL * 0.6), note: 'Simulasi kebocoran (demo).' } : d)),
          notifications: [
            makeNotif('leak', s.sim.now, `Potensi kebocoran: setoran ${c?.name ?? collectorId} kurang 40%.`, `/app/neraca/${collectorId}`, ['aggregator']),
            ...s.notifications,
          ],
        });
        return last.id;
      },

      markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => (n.audience.includes(s.role) ? { ...n, read: true } : n)) })),
      clearNotifications: () => set((s) => ({ notifications: s.notifications.filter((n) => !n.audience.includes(s.role)) })),
      setSim: (sim) => set((s) => ({ sim: { ...s.sim, ...sim } })),
      reset: () => set((s) => ({ ...initialData(), role: s.role })),
    }),
    {
      name: 'oilink-demo-v1', // kunci sama dengan v1 supaya data lama ikut termigrasi (di-reset)
      version: STORE_VERSION,
      // data versi lama (v1 Magelang, v2 tanpa paket) tidak kompatibel → mulai dari seed baru
      migrate: () => initialData() as unknown as AppState,
    },
  ),
);

export { LEAKY_COLLECTOR, SUBSCRIBER_ID };
