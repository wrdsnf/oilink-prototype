import { useMemo } from 'react';
import { useApp, litersOf, thresholdPctOf, subscriberWorkshops } from './useApp';
import { calcMonthlyFee, PLANS, type MonthlyFee, type PlanId } from '../lib/pricing';
import { pct } from '../lib/volume';
import { haversineKm } from '../lib/geo';
import { estimateConfidence } from '../lib/estimate';
import { computeLedger, type LedgerRow } from '../lib/ledger';
import { statusOf, type FillStatus } from '../components/ui';
import type { Collector, SensorState, Workshop } from '../lib/types';

export interface WorkshopRow {
  w: Workshop;
  collector: Collector | undefined;
  sensor: SensorState | undefined;
  liters: number;
  pct: number;
  thrPct: number;
  thrL: number;
  status: FillStatus;
  /** true = dari estimasi laporan QR, bukan sensor. */
  estimated: boolean;
  confidence: 'tinggi' | 'sedang' | 'rendah' | null;
  /** Waktu data terakhir (update sensor atau laporan QR). */
  updatedAt: number;
  requested: boolean;
  /** Jarak dari pangkalan pengepul mitranya (km). */
  distKm: number;
}

/** Baris bengkel aktif (yang terdaftar di OILINK). `includeInactive` untuk halaman detail. */
export function useWorkshopRows(includeInactive = false): WorkshopRow[] {
  const workshops = useApp((s) => s.workshops);
  const sensors = useApp((s) => s.sensors);
  const collectors = useApp((s) => s.collectors);
  const now = useApp((s) => s.sim.now);
  // estimasi bengkel QR cukup dihitung ulang tiap ±5 menit waktu simulasi
  const tick = Math.floor(now / 300_000);
  return useMemo(
    () =>
      workshops
        .filter((w) => includeInactive || w.enrolled)
        .map((w) => {
        const collector = collectors.find((c) => c.id === w.collectorId);
        const sensor = sensors[w.id];
        const liters = litersOf(w, sensors, now);
        const p = pct(liters, w.drum.capacityL);
        const thrPct = thresholdPctOf(w);
        const estimated = w.tier === 'qr';
        return {
          w,
          collector,
          sensor,
          liters,
          pct: p,
          thrPct,
          thrL: (thrPct / 100) * w.drum.capacityL,
          status: statusOf(p, thrPct, w.tier === 'qr' || w.online),
          estimated,
          confidence: estimated ? estimateConfidence(w.lastReport, now) : null,
          updatedAt: estimated ? w.lastReport.t : sensor?.updatedAt ?? w.lastReport.t,
          requested: w.pickupRequestedAt !== null,
          distKm: collector ? haversineKm(collector, w) : 0,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workshops, sensors, collectors, tick, includeInactive],
  );
}

const DAY = 24 * 3600_000;

/** Neraca liter semua pengepul dalam 90 hari terakhir. */
export function useLedger(days = 90): LedgerRow[] {
  const collectors = useApp((s) => s.collectors);
  const pickups = useApp((s) => s.pickups);
  const deposits = useApp((s) => s.deposits);
  const now = useApp((s) => s.sim.now);
  const day = Math.floor(now / DAY);
  return useMemo(
    () => computeLedger(collectors.map((c) => c.id), pickups, deposits, { since: now - days * DAY }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [collectors, pickups, deposits, day, days],
  );
}

/** Notifikasi untuk peran yang sedang aktif. */
export function useRoleNotifications() {
  const notifications = useApp((s) => s.notifications);
  const role = useApp((s) => s.role);
  return useMemo(() => notifications.filter((n) => n.audience.includes(role)), [notifications, role]);
}

export interface Subscription {
  plan: PlanId;
  workshops: number;
  sensors: number;
  included: number;
  /** Batas maksimal (Infinity untuk Pro). */
  max: number;
  full: boolean;
  fee: MonthlyFee;
  /** Biaya pemasangan bengkel baru bulan berjalan. */
  installFeeThisMonth: number;
  installsThisMonth: number;
  quotaLabel: string;
}

/** Ringkasan langganan pengepul demo: kuota, tagihan bulan ini, pemasangan. */
export function useSubscription(): Subscription {
  const plan = useApp((s) => s.plan);
  const workshops = useApp((s) => s.workshops);
  const installs = useApp((s) => s.installs);
  const now = useApp((s) => s.sim.now);
  const month = new Date(now).getMonth();
  return useMemo(() => {
    const mine = subscriberWorkshops(workshops);
    const sensors = mine.filter((w) => w.tier === 'iot').length;
    const p = PLANS[plan];
    const fee = calcMonthlyFee(plan, mine.length, sensors);
    const d = new Date(now);
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    const thisMonth = installs.filter((i) => i.at >= monthStart);
    const quotaLabel =
      plan === 'basic'
        ? `${mine.length} / ${p.maxWorkshops} bengkel`
        : `${mine.length} / ${p.includedWorkshops} bengkel${fee.extraWorkshops ? `, +${fee.extraWorkshops} tambahan` : ''}`;
    return {
      plan,
      workshops: mine.length,
      sensors,
      included: p.includedWorkshops,
      max: p.maxWorkshops,
      full: mine.length >= p.maxWorkshops,
      fee,
      installFeeThisMonth: thisMonth.reduce((a, i) => a + i.fee, 0),
      installsThisMonth: thisMonth.length,
      quotaLabel,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, workshops, installs, month]);
}
