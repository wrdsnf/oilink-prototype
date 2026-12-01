import type { DrumReport } from './types';

const DAY = 24 * 3600_000;

/** Pilihan laporan cepat dari stiker QR. */
export const REPORT_FRACTIONS = [
  { f: 0.25, label: '¼' },
  { f: 0.5, label: '½' },
  { f: 0.75, label: '¾' },
  { f: 1, label: 'Penuh' },
] as const;

/**
 * Estimasi isi drum bengkel QR (tanpa sensor):
 *   liter = liter laporan terakhir + laju harian × hari sejak laporan, dibatasi kapasitas drum.
 */
export function estimateLiters(report: DrumReport, dailyL: number, capacityL: number, now: number): number {
  const days = Math.max(0, now - report.t) / DAY;
  return Math.min(capacityL, Math.max(0, report.liters + dailyL * days));
}

/** Seberapa "tua" estimasinya — makin lama sejak laporan, makin kurang pasti. */
export function estimateConfidence(report: DrumReport, now: number): 'tinggi' | 'sedang' | 'rendah' {
  const days = (now - report.t) / DAY;
  if (days <= 3) return 'tinggi';
  if (days <= 10) return 'sedang';
  return 'rendah';
}

/** Ubah liter menjadi pilihan laporan terdekat (¼ / ½ / ¾ / penuh). */
export function nearestFraction(liters: number, capacityL: number): number {
  const f = liters / capacityL;
  return Math.min(1, Math.max(0.25, Math.round(f * 4) / 4));
}
