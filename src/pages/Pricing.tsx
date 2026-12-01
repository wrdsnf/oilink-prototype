import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, Check, Lock, Plus, Receipt, Store } from 'lucide-react';
import { useApp, SUBSCRIBER_ID } from '../store/useApp';
import { useSubscription } from '../store/derived';
import { calcMonthlyFee, FEATURES, hasFeature, PLANS, PRICING, recommendPlan, rupiah, type PlanId } from '../lib/pricing';
import { fmtDate } from '../lib/format';
import { Note, SectionTitle } from '../components/ui';

function PlanCards({ current, onPick }: { current?: PlanId; onPick?: (p: PlanId) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(['basic', 'pro'] as const).map((id) => {
        const p = PLANS[id];
        const active = current === id;
        return (
          <div key={id} className={`card flex flex-col p-4 ${active ? 'border-2 border-brand-700' : ''} ${id === 'pro' ? 'bg-gradient-to-b from-accent-50 to-white' : ''}`}>
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-lg font-bold">{p.name}</p>
              {active && <span className="rounded-md bg-brand-700 px-2 py-0.5 text-[11px] font-bold text-white">Paket aktif</span>}
            </div>
            <p className="mt-1">
              <span className="font-display text-2xl font-bold">{rupiah(p.monthly)}</span>
              <span className="text-sm text-slate-600">/bulan</span>
            </p>
            <p className="text-xs font-semibold text-slate-700">
              {id === 'basic'
                ? `Maksimal ${p.maxWorkshops} bengkel`
                : `Termasuk ${p.includedWorkshops} bengkel · +${rupiah(PRICING.extraWorkshopMonthly)}/bln per bengkel tambahan`}
            </p>
            <ul className="mt-3 flex-1 space-y-1.5 text-sm">
              {FEATURES.map((f) => {
                const on = hasFeature(id, f.key);
                return (
                  <li key={f.key} className={`flex items-start gap-2 ${on ? 'text-slate-800' : 'text-slate-400'}`}>
                    {on ? <Check size={15} className="mt-0.5 shrink-0 text-ok-500" /> : <Lock size={14} className="mt-0.5 shrink-0" />}
                    <span>
                      {f.label}
                      {f.key === 'sensor' && on && <span className="text-xs text-slate-500"> — {rupiah(PRICING.sensorAddonMonthly)}/bln per sensor</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
            {onPick && !active && (
              <button className={`${id === 'pro' ? 'btn-warn' : 'btn-secondary'} mt-3 w-full`} onClick={() => onPick(id)}>
                {id === 'pro' ? 'Upgrade ke Pro' : 'Pindah ke Basic'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

function FeeCalculator() {
  const [n, setN] = useState(12);
  const [sensors, setSensors] = useState(0);
  const rec = recommendPlan(n, sensors);
  const fee = calcMonthlyFee(rec, n, sensors);
  const basic = n <= PLANS.basic.maxWorkshops && sensors === 0 ? calcMonthlyFee('basic', n) : null;
  const pro = calcMonthlyFee('pro', n, sensors);
  return (
    <div className="card p-4">
      <p className="flex items-center gap-2 font-bold">
        <Calculator size={18} className="text-brand-700" /> Kalkulator simulasi
      </p>
      <label className="label mt-3" htmlFor="calc-n">
        Jumlah bengkel langganan: <b className="text-base text-slate-900">{n}</b>
      </label>
      <input id="calc-n" type="range" min={1} max={40} value={n} onChange={(e) => setN(Number(e.target.value))} className="w-full accent-[#0B2A66]" />
      <label className="label mt-2" htmlFor="calc-s">
        Sensor IoT (opsional): <b className="text-base text-slate-900">{sensors}</b>
      </label>
      <input id="calc-s" type="range" min={0} max={10} value={sensors} onChange={(e) => setSensors(Number(e.target.value))} className="w-full accent-[#0B2A66]" />

      <div className="mt-3 rounded-xl bg-brand-700 p-4 text-white">
        <p className="text-xs font-semibold text-brand-100">Paket disarankan</p>
        <p className="font-display text-xl font-bold">{PLANS[rec].name}</p>
        <p className="mt-1 font-display text-3xl font-bold text-accent-400">
          {rupiah(fee.total)}
          <span className="text-sm font-medium text-brand-100">/bulan</span>
        </p>
        <p className="text-sm text-brand-50">≈ {rupiah(fee.total / n)} per bengkel per bulan</p>
        <p className="mt-2 text-xs text-brand-100">
          {rupiah(fee.base)} paket
          {fee.extraWorkshops > 0 && ` + ${fee.extraWorkshops} × ${rupiah(PRICING.extraWorkshopMonthly)} bengkel tambahan`}
          {fee.sensors > 0 && ` + ${fee.sensors} × ${rupiah(PRICING.sensorAddonMonthly)} sensor`}
        </p>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-center text-xs">
        <div className={`rounded-lg p-2 ${rec === 'basic' ? 'bg-ok-50' : 'bg-slate-50'}`}>
          <p className="text-slate-600">Basic</p>
          <p className="font-bold">{basic ? rupiah(basic.total) : n > PLANS.basic.maxWorkshops ? `Tidak bisa (> ${PLANS.basic.maxWorkshops})` : 'Tanpa sensor'}</p>
        </div>
        <div className={`rounded-lg p-2 ${rec === 'pro' ? 'bg-ok-50' : 'bg-slate-50'}`}>
          <p className="text-slate-600">Pro</p>
          <p className="font-bold">{rupiah(pro.total)}</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-600">Biaya pemasangan sekali bayar: {n} × {rupiah(PRICING.installFeePerWorkshop)} = <b>{rupiah(n * PRICING.installFeePerWorkshop)}</b></p>
    </div>
  );
}

export default function Pricing() {
  const role = useApp((s) => s.role);
  const setPlan = useApp((s) => s.setPlan);
  const workshops = useApp((s) => s.workshops);
  const installs = useApp((s) => s.installs);
  const start = useApp((s) => s.subscriptionStart);
  const collectorName = useApp((s) => s.collectors.find((c) => c.id === SUBSCRIBER_ID)?.name);
  const now = useApp((s) => s.sim.now);
  const sub = useSubscription();

  if (role !== 'collector') {
    return (
      <div>
        <h1 className="text-xl font-bold">Model harga OILINK</h1>
        <p className="text-sm text-slate-600">Yang membayar adalah pengepul oli bekas — mereka berlangganan untuk mengelola bengkel langganannya.</p>
        <div className="mt-3">
          <Note>Bengkel, pengumpul berizin, dan produsen pelumas memakai OILINK gratis. Biaya pemasangan stiker QR di bengkel dibayar pengepul ({rupiah(PRICING.installFeePerWorkshop)} per bengkel).</Note>
        </div>
        <SectionTitle>Paket pengepul</SectionTitle>
        <PlanCards />
        <SectionTitle>Simulasi biaya</SectionTitle>
        <FeeCalculator />
      </div>
    );
  }

  const thisMonth = installs.filter((i) => i.at >= new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime());
  const pctBar = Math.min(100, (sub.workshops / (sub.plan === 'basic' ? sub.max : sub.included)) * 100);

  return (
    <div>
      <h1 className="text-xl font-bold">Paket & Tagihan</h1>
      <p className="text-sm text-slate-600">
        {collectorName} · berlangganan sejak {fmtDate(start)}
      </p>

      <div className="card mt-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-bold">
            <Store size={18} className="text-brand-700" /> Kuota bengkel
          </p>
          <span className="rounded-md bg-brand-700 px-2 py-0.5 text-xs font-bold text-white">{PLANS[sub.plan].name}</span>
        </div>
        <p className="mt-2 font-display text-2xl font-bold">{sub.quotaLabel}</p>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${sub.full && sub.plan === 'basic' ? 'bg-red-600' : sub.fee.extraWorkshops ? 'bg-accent-500' : 'bg-ok-500'}`} style={{ width: `${pctBar}%` }} />
        </div>
        <p className="mt-1 text-xs text-slate-600">
          {sub.plan === 'basic'
            ? sub.full
              ? 'Kuota Basic penuh — upgrade ke Pro untuk menambah bengkel.'
              : `Sisa ${sub.max - sub.workshops} slot bengkel.`
            : sub.fee.extraWorkshops
              ? `${sub.fee.extraWorkshops} bengkel di atas kuota, ditagih ${rupiah(PRICING.extraWorkshopMonthly)}/bln per bengkel.`
              : `Sisa ${sub.included - sub.workshops} bengkel sebelum ada biaya tambahan.`}
        </p>
        <Link to="/app/bengkel-baru" className="btn-primary mt-3 w-full">
          <Plus size={18} /> Tambah bengkel
        </Link>
      </div>

      <SectionTitle>
        <span className="flex items-center gap-2">
          <Receipt size={18} className="text-brand-700" /> Rincian tagihan bulan ini
        </span>
      </SectionTitle>
      <div className="card p-4 text-sm">
        <dl className="space-y-2">
          <div className="flex justify-between gap-3">
            <dt>Paket {PLANS[sub.plan].name}</dt>
            <dd className="font-semibold tabular-nums">{rupiah(sub.fee.base)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>
              Bengkel tambahan
              <span className="block text-xs text-slate-500">
                {sub.plan === 'pro' ? `${sub.fee.extraWorkshops} × ${rupiah(PRICING.extraWorkshopMonthly)}` : 'Tidak tersedia di Basic'}
              </span>
            </dt>
            <dd className="font-semibold tabular-nums">{rupiah(sub.fee.extraFee)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>
              Sensor IoT <span className="rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-600">OPSIONAL</span>
              <span className="block text-xs text-slate-500">
                {sub.plan === 'pro' ? `${sub.fee.sensors} × ${rupiah(PRICING.sensorAddonMonthly)}` : 'Add-on khusus Pro'}
              </span>
            </dt>
            <dd className="font-semibold tabular-nums">{rupiah(sub.fee.sensorFee)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-slate-200 pt-2 text-base">
            <dt className="font-bold">Total bulanan</dt>
            <dd className="font-display font-bold tabular-nums">{rupiah(sub.fee.total)}</dd>
          </div>
        </dl>
        <div className="mt-4 rounded-xl bg-slate-50 p-3">
          <div className="flex justify-between gap-3">
            <span>
              Biaya pemasangan bulan ini
              <span className="block text-xs text-slate-500">
                {sub.installsThisMonth} bengkel baru × {rupiah(PRICING.installFeePerWorkshop)} (sekali bayar)
              </span>
            </span>
            <b className="tabular-nums">{rupiah(sub.installFeeThisMonth)}</b>
          </div>
          {thisMonth.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-xs text-slate-600">
              {thisMonth.map((i) => (
                <li key={i.workshopId} className="flex justify-between">
                  <span>{workshops.find((w) => w.id === i.workshopId)?.name}</span>
                  <span>{fmtDate(i.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="mt-3 flex justify-between gap-3 text-base">
          <b>Total ditagih bulan ini</b>
          <b className="font-display tabular-nums text-brand-700">{rupiah(sub.fee.total + sub.installFeeThisMonth)}</b>
        </p>
        <p className="mt-1 text-[11px] text-slate-500">Simulasi — tidak ada pembayaran sungguhan.</p>
      </div>

      <SectionTitle>Pilih paket</SectionTitle>
      <PlanCards current={sub.plan} onPick={setPlan} />
      {sub.plan === 'pro' && sub.workshops > PLANS.basic.maxWorkshops && (
        <p className="mt-2 text-xs text-slate-600">Pindah ke Basic: hanya {PLANS.basic.maxWorkshops} bengkel yang tetap aktif, sisanya dinonaktifkan sampai upgrade lagi (demo).</p>
      )}

      <SectionTitle>Simulasi biaya</SectionTitle>
      <FeeCalculator />
    </div>
  );
}
