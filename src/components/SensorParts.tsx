import { useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useWorkshopRows } from '../store/derived';
import { predictThreshold } from '../lib/prediction';
import { fmtDateTime, fmtHours } from '../lib/format';

/** Prediksi kapan drum bengkel bersensor mencapai ambang (regresi linear 48 jam). */
export function PredictionCard({ workshopId }: { workshopId: string }) {
  const row = useWorkshopRows().find((r) => r.w.id === workshopId);
  const history = useApp((s) => s.history[workshopId]);
  const now = useApp((s) => s.sim.now);
  const liters = row ? Math.round(row.liters) : 0;
  const prediction = useMemo(
    () => (row ? predictThreshold(history ?? [], row.liters, row.thrL, now) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history, row?.thrL, liters],
  );
  if (!row) return null;
  return (
    <div className="card flex items-start gap-3 p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
        <TrendingUp size={18} />
      </span>
      <div className="text-sm">
        {!row.w.online ? (
          <p>Sensor offline — prediksi tidak tersedia sampai sensor terhubung lagi.</p>
        ) : prediction?.status === 'ok' ? (
          <>
            <p className="font-bold">Diperkirakan mencapai ambang dalam ± {fmtHours(prediction.hours)}</p>
            <p className="text-slate-600">Perkiraan: {fmtDateTime(prediction.at)}</p>
            <p className="mt-1 text-xs text-slate-500">
              Regresi linear 48 jam terakhir · laju ±{prediction.slopeLph.toFixed(2)} L/jam · R² {prediction.r2.toFixed(2)}
            </p>
          </>
        ) : prediction?.status === 'reached' ? (
          <p className="font-bold text-red-700">Drum sudah mencapai ambang — siap dijemput.</p>
        ) : prediction?.status === 'not-filling' ? (
          <p>Drum hampir tidak bertambah dalam 48 jam terakhir.</p>
        ) : (
          <p>Tidak cukup data untuk prediksi (butuh minimal 12 jam data sejak penjemputan terakhir).</p>
        )}
      </div>
    </div>
  );
}

/** Grafik riwayat isi drum dari sensor (14 hari). */
export function FillChart({ workshopId }: { workshopId: string }) {
  const history = useApp((s) => s.history[workshopId]);
  const w = useApp((s) => s.workshops.find((x) => x.id === workshopId));
  const data = useMemo(() => (history ?? []).map((p) => ({ t: p.t, l: p.l })), [history]);
  if (!w) return null;
  const thrPct = w.thresholdPct ?? 80;
  const thrL = (thrPct / 100) * w.drum.capacityL;
  return (
    <div className="card p-2 pt-4">
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: -18, right: 8, top: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="fillGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0B2A66" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#0B2A66" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="t"
              type="number"
              domain={['dataMin', 'dataMax']}
              scale="time"
              tickFormatter={(t: number) => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
              tick={{ fontSize: 10, fill: '#475569' }}
              minTickGap={24}
            />
            <YAxis domain={[0, w.drum.capacityL]} tick={{ fontSize: 10, fill: '#475569' }} unit=" L" width={52} />
            <Tooltip labelFormatter={(t) => fmtDateTime(Number(t))} formatter={(v) => [`${Number(v).toFixed(1)} L`, 'Isi drum']} />
            <ReferenceLine y={thrL} stroke="#dc2626" strokeDasharray="5 4" label={{ value: `Ambang ${thrPct}%`, fontSize: 10, fill: '#b91c1c', position: 'insideTopRight' }} />
            <Area type="monotone" dataKey="l" stroke="#0B2A66" strokeWidth={2} fill="url(#fillGrad)" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
