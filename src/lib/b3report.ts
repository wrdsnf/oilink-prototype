import type { Pickup } from './types';

const DAY = 24 * 3600_000;

export interface Quarter {
  year: number;
  /** 1–4 */
  q: number;
  start: number;
  /** Akhir triwulan (eksklusif). */
  end: number;
  label: string;
}

const ROMAN = ['I', 'II', 'III', 'IV'];

export function quarterOf(t: number): Quarter {
  const d = new Date(t);
  const year = d.getFullYear();
  const q = Math.floor(d.getMonth() / 3) + 1;
  const start = new Date(year, (q - 1) * 3, 1).getTime();
  const end = new Date(year, q * 3, 1).getTime();
  return { year, q, start, end, label: `Triwulan ${ROMAN[q - 1]} ${year}` };
}

export interface QuarterReport {
  quarter: Quarter;
  totalL: number;
  count: number;
  items: Pickup[];
  /** liter per pengepul */
  byCollector: Record<string, number>;
}

/** Kelompokkan serah terima per triwulan (terbaru dulu). */
export function aggregateByQuarter(pickups: Pickup[]): QuarterReport[] {
  const map = new Map<string, QuarterReport>();
  for (const p of pickups) {
    const quarter = quarterOf(p.createdAt);
    const key = `${quarter.year}-${quarter.q}`;
    let r = map.get(key);
    if (!r) {
      r = { quarter, totalL: 0, count: 0, items: [], byCollector: {} };
      map.set(key, r);
    }
    r.totalL += p.volumeL;
    r.count += 1;
    r.items.push(p);
    r.byCollector[p.collectorId] = (r.byCollector[p.collectorId] ?? 0) + p.volumeL;
  }
  const out = [...map.values()].sort((a, b) => b.quarter.start - a.quarter.start);
  for (const r of out) r.items.sort((a, b) => a.createdAt - b.createdAt);
  return out;
}

/**
 * Batas lapor: laporan limbah B3 triwulan berjalan jatuh tempo di akhir triwulan.
 * Mengembalikan tanggal jatuh tempo dan sisa hari (dibulatkan ke atas).
 */
export function quarterDeadline(now: number): { quarter: Quarter; due: number; daysLeft: number } {
  const quarter = quarterOf(now);
  const due = quarter.end - 1;
  return { quarter, due, daysLeft: Math.max(0, Math.ceil((quarter.end - now) / DAY)) };
}
