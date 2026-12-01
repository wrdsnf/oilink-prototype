import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, Droplets, ScanLine, Store } from 'lucide-react';
import { useApp } from '../store/useApp';
import { SPONSOR_NAME } from '../data/seed';
import { fmtL } from '../lib/format';
import { Note, SectionTitle, Stat } from '../components/ui';
import type { Kabupaten } from '../lib/types';

const DAY = 24 * 3600_000;
const KABS: Kabupaten[] = ['Sleman', 'Kota Yogyakarta', 'Bantul'];

/** Dashboard agregat untuk produsen pelumas — tanpa data pribadi bengkel. */
export default function SponsorHome() {
  const workshops = useApp((s) => s.workshops);
  const pickups = useApp((s) => s.pickups);
  const deposits = useApp((s) => s.deposits);
  const now = useApp((s) => s.sim.now);
  const day = Math.floor(now / DAY);

  const data = useMemo(() => {
    const days = 90;
    const since = now - days * DAY;
    const kabOf = new Map(workshops.map((w) => [w.id, w.kabupaten]));
    const depositedPickup = new Set(deposits.flatMap((d) => d.pickupIds));
    // perkiraan oli bekas yang dihasilkan bengkel program selama 90 hari
    const generated = workshops.reduce((a, w) => a + w.dailyL * days, 0);
    const recent = pickups.filter((p) => p.createdAt >= since);
    const collected = recent.reduce((a, p) => a + p.volumeL, 0);
    const received = deposits.filter((d) => d.createdAt >= since).reduce((a, d) => a + d.receivedL, 0);

    const perKab = KABS.map((k) => {
      const ps = recent.filter((p) => kabOf.get(p.workshopId) === k);
      return {
        kab: k,
        tercatat: ps.reduce((a, p) => a + p.volumeL, 0),
        'sampai pengolah': ps.filter((p) => depositedPickup.has(p.id)).reduce((a, p) => a + p.volumeL, 0),
        bengkel: workshops.filter((w) => w.kabupaten === k).length,
      };
    });

    const months = new Map<string, { bulan: string; tercatat: number; diterima: number; t: number }>();
    const key = (t: number) => {
      const d = new Date(t);
      return { k: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('id-ID', { month: 'short' }), t: new Date(d.getFullYear(), d.getMonth(), 1).getTime() };
    };
    for (const p of recent) {
      const { k, label, t } = key(p.createdAt);
      const m = months.get(k) ?? { bulan: label, tercatat: 0, diterima: 0, t };
      m.tercatat += p.volumeL;
      months.set(k, m);
    }
    for (const d of deposits.filter((x) => x.createdAt >= since)) {
      const { k, label, t } = key(d.createdAt);
      const m = months.get(k) ?? { bulan: label, tercatat: 0, diterima: 0, t };
      m.diterima += d.receivedL;
      months.set(k, m);
    }
    // bulan berjalan baru ditampilkan setelah lewat setengah bulan, supaya grafik tidak tampak anjlok
    const cur = new Date(now);
    const curStart = new Date(cur.getFullYear(), cur.getMonth(), 1).getTime();
    const trend = [...months.values()].filter((m) => m.t !== curStart || cur.getDate() >= 15).sort((a, b) => a.t - b.t);
    return { generated, collected, received, tracedPct: Math.min(100, (received / generated) * 100), perKab, trend };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workshops, pickups, deposits, day]);

  return (
    <div>
      <p className="text-xs font-medium text-slate-500">Dashboard produsen pelumas</p>
      <h1 className="text-xl font-bold">Program Anti Oli Palsu DIY</h1>

      <div className="card mt-3 flex items-center gap-3 border-accent-500 bg-accent-50 p-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-500 text-slate-900">
          <Award size={22} />
        </span>
        <p className="text-sm">
          Program anti oli palsu disponsori oleh <b>{SPONSOR_NAME}</b>. Setiap liter oli bekas yang tertelusur sampai pengolah resmi tidak bisa dipakai jadi bahan oli palsu.
        </p>
      </div>

      <div className="card mt-3 p-4 text-center">
        <p className="text-sm font-semibold text-slate-600">Oli bekas tertelusur sampai pengolah resmi (90 hari)</p>
        <p className="font-display text-5xl font-bold text-ok-700">{data.tracedPct.toFixed(0)}%</p>
        <div className="mx-auto mt-2 h-3 max-w-xs overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-ok-500" style={{ width: `${data.tracedPct}%` }} />
        </div>
        <p className="mt-2 text-xs text-slate-600">
          vs. rata-rata nasional <b>±10%</b> · {fmtL(data.received)} diterima pengolah dari perkiraan {fmtL(data.generated)} yang dihasilkan bengkel program
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Stat Icon={Store} label="Bengkel dalam program" value={String(workshops.length)} sub={`${workshops.filter((w) => w.tier === 'iot').length} bersensor`} />
        <Stat Icon={ScanLine} tone="ok" label="Tercatat dari bengkel" value={fmtL(data.collected)} sub="90 hari terakhir" />
      </div>

      <SectionTitle>Liter per kabupaten/kota (90 hari)</SectionTitle>
      <div className="card p-2 pt-4">
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.perKab} margin={{ left: -10, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="kab" tick={{ fontSize: 11, fill: '#334155' }} />
              <YAxis tick={{ fontSize: 10, fill: '#475569' }} unit=" L" width={60} />
              <Tooltip formatter={(v) => `${Number(v).toLocaleString('id-ID')} L`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="tercatat" fill="#0B2A66" radius={[4, 4, 0, 0]} />
              <Bar dataKey="sampai pengolah" fill="#1FA3A0" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <SectionTitle>Tren bulanan</SectionTitle>
      <div className="card p-2 pt-4">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.trend} margin={{ left: -10, right: 12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="bulan" tick={{ fontSize: 11, fill: '#334155' }} />
              <YAxis tick={{ fontSize: 10, fill: '#475569' }} unit=" L" width={60} />
              <Tooltip formatter={(v) => `${Number(v).toLocaleString('id-ID')} L`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="tercatat" name="Tercatat dari bengkel" stroke="#0B2A66" strokeWidth={2.5} dot />
              <Line type="monotone" dataKey="diterima" name="Diterima pengolah" stroke="#1FA3A0" strokeWidth={2.5} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <p className="mt-1 text-[11px] text-slate-500">Bulan berjalan ditampilkan setelah tanggal 15.</p>

      <div className="mt-4">
        <Note>
          <p className="flex items-start gap-2">
            <Droplets size={16} className="mt-0.5 shrink-0" />
            Data agregat — tanpa nama atau data pribadi bengkel. Perkiraan oli bekas yang dihasilkan memakai laju rata-rata tiap bengkel.
          </p>
        </Note>
      </div>
    </div>
  );
}
