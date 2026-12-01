/**
 * MODEL HARGA OILINK — satu-satunya tempat angka harga & batas paket.
 * Ubah angka di sini; UI membaca semuanya dari file ini.
 *
 * Pelanggan yang membayar adalah PENGEPUL oli bekas.
 */

export type PlanId = 'basic' | 'pro';

export const PRICING = {
  /** Biaya pemasangan per bengkel baru (sekali bayar): stiker QR + pemasangan + onboarding. */
  installFeePerWorkshop: 50_000,
  /** Tambahan per bengkel per bulan di atas kuota paket (khusus Pro). */
  extraWorkshopMonthly: 10_000,
  /** Add-on sensor IoT per sensor per bulan (opsional, bengkel besar, khusus Pro). */
  sensorAddonMonthly: 75_000,
} as const;

export type FeatureKey = 'qr' | 'report' | 'simpleRoute' | 'routeOpt' | 'prediction' | 'history' | 'sensor';

export const FEATURES: { key: FeatureKey; label: string }[] = [
  { key: 'qr', label: 'QR drum + scan serah terima + bukti via WhatsApp' },
  { key: 'report', label: 'Lapor isi drum oleh bengkel + notifikasi drum penuh' },
  { key: 'simpleRoute', label: 'Daftar siap jemput + rute sederhana' },
  { key: 'routeOpt', label: 'Optimasi rute (pilih bengkel, 2-opt, pecah trip sesuai kapasitas)' },
  { key: 'prediction', label: 'Prediksi drum penuh + dashboard isi semua drum' },
  { key: 'history', label: 'Riwayat & laporan serah terima, ekspor CSV, neraca liter' },
  { key: 'sensor', label: 'Sensor IoT add-on (opsional)' },
];

export interface PlanDef {
  id: PlanId;
  name: string;
  monthly: number;
  /** Bengkel yang sudah termasuk harga paket. */
  includedWorkshops: number;
  /** Batas maksimal bengkel (Infinity = tanpa batas, bayar tambahan). */
  maxWorkshops: number;
  features: FeatureKey[];
}

export const PLANS: Record<PlanId, PlanDef> = {
  basic: {
    id: 'basic',
    name: 'Basic',
    monthly: 70_000,
    includedWorkshops: 5,
    maxWorkshops: 5,
    features: ['qr', 'report', 'simpleRoute'],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    monthly: 150_000,
    includedWorkshops: 18,
    maxWorkshops: Infinity,
    features: ['qr', 'report', 'simpleRoute', 'routeOpt', 'prediction', 'history', 'sensor'],
  },
};

export function hasFeature(plan: PlanId, f: FeatureKey): boolean {
  return PLANS[plan].features.includes(f);
}

export interface MonthlyFee {
  base: number;
  extraWorkshops: number;
  extraFee: number;
  sensors: number;
  sensorFee: number;
  total: number;
  /** true bila jumlah bengkel melebihi batas paket (mis. Basic > 5). */
  overLimit: boolean;
}

/** Tagihan bulanan pengepul. Sensor hanya dihitung bila paket mendukung add-on sensor. */
export function calcMonthlyFee(plan: PlanId, workshops: number, sensors = 0): MonthlyFee {
  const p = PLANS[plan];
  const n = Math.max(0, Math.floor(workshops));
  const extraWorkshops = p.maxWorkshops === Infinity ? Math.max(0, n - p.includedWorkshops) : 0;
  const extraFee = extraWorkshops * PRICING.extraWorkshopMonthly;
  const s = hasFeature(plan, 'sensor') ? Math.max(0, Math.floor(sensors)) : 0;
  const sensorFee = s * PRICING.sensorAddonMonthly;
  return {
    base: p.monthly,
    extraWorkshops,
    extraFee,
    sensors: s,
    sensorFee,
    total: p.monthly + extraFee + sensorFee,
    overLimit: n > p.maxWorkshops,
  };
}

/** Biaya pemasangan (sekali bayar) untuk sejumlah bengkel baru. */
export function calcInstallFee(newWorkshops: number): number {
  return Math.max(0, Math.floor(newWorkshops)) * PRICING.installFeePerWorkshop;
}

/** Bolehkah pengepul menambah satu bengkel lagi? */
export function canAddWorkshop(plan: PlanId, current: number): boolean {
  return current + 1 <= PLANS[plan].maxWorkshops;
}

/** Paket termurah yang memenuhi kebutuhan (jumlah bengkel & sensor). */
export function recommendPlan(workshops: number, sensors = 0): PlanId {
  if (workshops <= PLANS.basic.maxWorkshops && sensors === 0) {
    return calcMonthlyFee('basic', workshops).total <= calcMonthlyFee('pro', workshops).total ? 'basic' : 'pro';
  }
  return 'pro';
}

const IDR = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

/** Format rupiah: 150000 → "Rp 150.000" (spasi tak terputus dari Intl). */
export function rupiah(n: number): string {
  return IDR.format(Math.round(n));
}
