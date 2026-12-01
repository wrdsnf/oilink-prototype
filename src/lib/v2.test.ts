import { describe, expect, it } from 'vitest';
import { estimateConfidence, estimateLiters, nearestFraction } from './estimate';
import { checkDeposit, computeLedger, gapPct } from './ledger';
import { aggregateByQuarter, quarterDeadline, quarterOf } from './b3report';
import type { Deposit, Pickup } from './types';

const DAY = 24 * 3600_000;

describe('estimate.ts — estimasi isi drum bengkel QR', () => {
  const now = new Date(2026, 11, 1, 12).getTime();

  it('laporan terakhir + laju × hari', () => {
    expect(estimateLiters({ t: now - 4 * DAY, liters: 50, source: 'report' }, 6, 200, now)).toBeCloseTo(74);
  });

  it('dibatasi kapasitas drum', () => {
    expect(estimateLiters({ t: now - 60 * DAY, liters: 150, source: 'report' }, 6, 200, now)).toBe(200);
  });

  it('laporan di masa depan tidak mengurangi isi', () => {
    expect(estimateLiters({ t: now + DAY, liters: 80, source: 'report' }, 6, 200, now)).toBe(80);
  });

  it('kepastian turun seiring waktu', () => {
    expect(estimateConfidence({ t: now - DAY, liters: 0, source: 'report' }, now)).toBe('tinggi');
    expect(estimateConfidence({ t: now - 7 * DAY, liters: 0, source: 'report' }, now)).toBe('sedang');
    expect(estimateConfidence({ t: now - 20 * DAY, liters: 0, source: 'report' }, now)).toBe('rendah');
  });

  it('pembulatan ke pilihan ¼ / ½ / ¾ / penuh', () => {
    expect(nearestFraction(110, 200)).toBe(0.5);
    expect(nearestFraction(160, 200)).toBe(0.75);
    expect(nearestFraction(10, 200)).toBe(0.25);
    expect(nearestFraction(195, 200)).toBe(1);
  });
});

const pk = (id: string, collectorId: string, volumeL: number, createdAt: number, depositId: string | null = null): Pickup => ({
  id,
  createdAt,
  workshopId: 'w',
  workshopName: 'W',
  collectorId,
  volumeL,
  oilType: 'motor',
  note: '',
  depositId,
});
const dp = (id: string, collectorId: string, pickupIds: string[], receivedL: number, createdAt: number): Deposit => ({
  id,
  createdAt,
  collectorId,
  pickupIds,
  declaredL: 0,
  receivedL,
  note: '',
});

describe('ledger.ts — neraca liter per pengepul', () => {
  const t = new Date(2026, 10, 15).getTime();
  const pickups = [
    pk('a1', 'A', 200, t, 'dA'),
    pk('a2', 'A', 100, t, 'dA'),
    pk('b1', 'B', 200, t, 'dB'),
    pk('b2', 'B', 200, t, 'dB'),
    pk('b3', 'B', 150, t), // belum disetor
  ];
  const deposits = [dp('dA', 'A', ['a1', 'a2'], 294, t + DAY), dp('dB', 'B', ['b1', 'b2'], 300, t + DAY)];

  it('menghitung selisih persen', () => {
    expect(gapPct(400, 300)).toBe(25);
    expect(gapPct(0, 0)).toBe(0);
  });

  it('pengepul jujur tidak ditandai, pengepul selisih 25% ditandai bocor', () => {
    const [a, b] = computeLedger(['A', 'B'], pickups, deposits);
    expect(a.takenL).toBe(300);
    expect(a.depositedL).toBe(294);
    expect(a.gapPct).toBeCloseTo(2);
    expect(a.leak).toBe(false);
    expect(b.takenL).toBe(400);
    expect(b.gapPct).toBeCloseTo(25);
    expect(b.leak).toBe(true);
  });

  it('oli yang belum disetor dihitung sebagai pending, bukan kebocoran', () => {
    const [, b] = computeLedger(['A', 'B'], pickups, deposits);
    expect(b.pendingL).toBe(150);
    expect(b.takenL).toBe(400);
  });

  it('ambang bisa diatur', () => {
    const [, b] = computeLedger(['A', 'B'], pickups, deposits, { thresholdPct: 30 });
    expect(b.leak).toBe(false);
  });

  it('filter rentang waktu', () => {
    const [a] = computeLedger(['A'], pickups, deposits, { since: t + 2 * DAY });
    expect(a.takenL).toBe(0);
    expect(a.deposits).toBe(0);
  });

  it('cek per dokumen setoran', () => {
    const c = checkDeposit(deposits[1], pickups);
    expect(c.declaredL).toBe(400);
    expect(c.gapL).toBe(100);
    expect(c.leak).toBe(true);
  });
});

describe('b3report.ts — laporan limbah B3 per triwulan', () => {
  it('menentukan triwulan', () => {
    const q = quarterOf(new Date(2026, 10, 20).getTime());
    expect(q.q).toBe(4);
    expect(q.label).toBe('Triwulan IV 2026');
    expect(new Date(q.start).getMonth()).toBe(9);
    expect(quarterOf(new Date(2026, 8, 30).getTime()).q).toBe(3);
  });

  it('agregasi per triwulan, terbaru dulu', () => {
    const items = [
      pk('1', 'A', 180, new Date(2026, 8, 5).getTime()),
      pk('2', 'A', 190, new Date(2026, 8, 25).getTime()),
      pk('3', 'B', 170, new Date(2026, 9, 10).getTime()),
      pk('4', 'A', 200, new Date(2026, 10, 3).getTime()),
    ];
    const r = aggregateByQuarter(items);
    expect(r.map((x) => x.quarter.q)).toEqual([4, 3]);
    expect(r[0].totalL).toBe(370);
    expect(r[0].count).toBe(2);
    expect(r[0].byCollector).toEqual({ B: 170, A: 200 });
    expect(r[1].totalL).toBe(370);
    expect(r[1].items[0].id).toBe('1');
  });

  it('sisa hari sampai batas lapor triwulan', () => {
    const d = quarterDeadline(new Date(2026, 11, 1, 0, 0).getTime());
    expect(d.daysLeft).toBe(31);
    expect(d.quarter.q).toBe(4);
  });
});
