import { describe, expect, it } from 'vitest';
import { calcInstallFee, calcMonthlyFee, canAddWorkshop, hasFeature, PLANS, PRICING, recommendPlan, rupiah } from './pricing';

describe('pricing.ts — model harga pengepul', () => {
  it('Basic 5 bengkel = Rp70.000', () => {
    const f = calcMonthlyFee('basic', 5);
    expect(f.total).toBe(70_000);
    expect(f.overLimit).toBe(false);
  });

  it('Basic menolak bengkel ke-6', () => {
    expect(canAddWorkshop('basic', 4)).toBe(true);
    expect(canAddWorkshop('basic', 5)).toBe(false);
    expect(calcMonthlyFee('basic', 6).overLimit).toBe(true);
  });

  it('Pro 18 bengkel = Rp150.000', () => {
    const f = calcMonthlyFee('pro', 18);
    expect(f.total).toBe(150_000);
    expect(f.extraWorkshops).toBe(0);
  });

  it('Pro di bawah 18 bengkel tetap Rp150.000', () => {
    expect(calcMonthlyFee('pro', 6).total).toBe(150_000);
  });

  it('Pro 25 bengkel = 150.000 + 7 × 10.000 = Rp220.000', () => {
    const f = calcMonthlyFee('pro', 25);
    expect(f.extraWorkshops).toBe(7);
    expect(f.extraFee).toBe(70_000);
    expect(f.total).toBe(220_000);
  });

  it('Pro selalu boleh menambah bengkel', () => {
    expect(canAddWorkshop('pro', 18)).toBe(true);
    expect(canAddWorkshop('pro', 40)).toBe(true);
  });

  it('pemasangan 3 bengkel = Rp150.000', () => {
    expect(calcInstallFee(3)).toBe(150_000);
    expect(calcInstallFee(0)).toBe(0);
  });

  it('add-on sensor dihitung di Pro, diabaikan di Basic', () => {
    expect(calcMonthlyFee('pro', 18, 2).total).toBe(150_000 + 2 * PRICING.sensorAddonMonthly);
    expect(calcMonthlyFee('basic', 5, 2).sensorFee).toBe(0);
    expect(hasFeature('basic', 'sensor')).toBe(false);
    expect(hasFeature('pro', 'routeOpt')).toBe(true);
  });

  it('rekomendasi paket', () => {
    expect(recommendPlan(3)).toBe('basic');
    expect(recommendPlan(5)).toBe('basic');
    expect(recommendPlan(6)).toBe('pro');
    expect(recommendPlan(4, 1)).toBe('pro');
  });

  it('semua fitur Basic juga ada di Pro', () => {
    for (const f of PLANS.basic.features) expect(PLANS.pro.features).toContain(f);
  });

  it('format rupiah', () => {
    expect(rupiah(220000).replace(/\s/g, ' ')).toBe('Rp 220.000');
  });
});
