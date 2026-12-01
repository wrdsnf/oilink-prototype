import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { useApp } from '../store/useApp';
import { toCsv } from '../lib/misc';
import { checkDeposit } from '../lib/ledger';
import { fmtDate, fmtDateTime, fmtL, OIL_LABEL } from '../lib/format';
import { useActiveWorkshopId } from './WorkshopHome';
import { downloadCsv } from './B3Report';
import { ProGate } from '../components/ui';

const toInputDate = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function History() {
  const role = useApp((s) => s.role);
  const pickups = useApp((s) => s.pickups);
  const deposits = useApp((s) => s.deposits);
  const workshops = useApp((s) => s.workshops);
  const collectors = useApp((s) => s.collectors);
  const activeCollectorId = useApp((s) => s.activeCollectorId);
  const activeWorkshopId = useActiveWorkshopId();
  const now = useApp((s) => s.sim.now);
  const isWorkshop = role === 'workshop-qr' || role === 'workshop-iot';
  const [tab, setTab] = useState<'pickup' | 'deposit'>('pickup');
  const [ws, setWs] = useState('');
  const [col, setCol] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const f = from ? new Date(`${from}T00:00:00`).getTime() : -Infinity;
  const t = to ? new Date(`${to}T23:59:59`).getTime() : Infinity;
  const scopeCollector = role === 'collector' ? activeCollectorId : col;

  const filteredPickups = useMemo(
    () =>
      pickups.filter(
        (p) =>
          (isWorkshop ? p.workshopId === activeWorkshopId : (!ws || p.workshopId === ws) && (!scopeCollector || p.collectorId === scopeCollector)) &&
          p.createdAt >= f &&
          p.createdAt <= t,
      ),
    [pickups, isWorkshop, activeWorkshopId, ws, scopeCollector, f, t],
  );
  const filteredDeposits = useMemo(
    () => deposits.filter((d) => (!scopeCollector || d.collectorId === scopeCollector) && d.createdAt >= f && d.createdAt <= t),
    [deposits, scopeCollector, f, t],
  );

  const perMonth = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of filteredPickups) {
      const k = new Date(p.createdAt).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
      m.set(k, (m.get(k) ?? 0) + p.volumeL);
    }
    return [...m.entries()].reverse();
  }, [filteredPickups]);

  const cName = (id: string) => collectors.find((c) => c.id === id)?.name ?? id;

  const exportCsv = () => {
    if (tab === 'pickup') {
      downloadCsv(
        `oilink-serah-terima-${toInputDate(now)}.csv`,
        toCsv(
          ['id', 'waktu', 'bengkel_id', 'bengkel', 'lapis', 'pengepul', 'volume_l', 'jenis_oli', 'catatan', 'no_setoran'],
          filteredPickups.map((p) => [
            p.id,
            new Date(p.createdAt).toISOString(),
            p.workshopId,
            p.workshopName,
            workshops.find((w) => w.id === p.workshopId)?.tier ?? '',
            cName(p.collectorId),
            p.volumeL,
            p.oilType,
            p.note,
            p.depositId ?? '',
          ]),
        ),
      );
    } else {
      downloadCsv(
        `oilink-setoran-${toInputDate(now)}.csv`,
        toCsv(
          ['id', 'waktu', 'pengepul', 'jumlah_serah_terima', 'liter_dokumen', 'liter_diterima', 'selisih_persen', 'potensi_kebocoran'],
          filteredDeposits.map((d) => {
            const c = checkDeposit(d, pickups);
            return [d.id, new Date(d.createdAt).toISOString(), cName(d.collectorId), d.pickupIds.length, c.declaredL, d.receivedL, c.gapPct.toFixed(1), c.leak ? 'ya' : 'tidak'];
          }),
        ),
      );
    }
  };

  const total = filteredPickups.reduce((a, p) => a + p.volumeL, 0);
  const showDeposits = role === 'aggregator' || role === 'collector';

  return (
    <ProGate title="Riwayat & laporan (Pro)" desc="Riwayat serah terima, setoran, rekap per bulan, dan ekspor CSV.">
    <div>
      <h1 className="text-xl font-bold">{isWorkshop ? 'Riwayat serah terima' : 'Riwayat & laporan'}</h1>
      <p className="text-sm text-slate-600">
        {isWorkshop ? 'Semua oli bekas yang sudah dijemput dari bengkel Anda, lengkap dengan bukti resmi.' : 'Serah terima bengkel → pengepul dan setoran pengepul → pengumpul berizin.'}
      </p>

      {showDeposits && (
        <div className="mt-3 grid grid-cols-2 rounded-xl bg-white p-1 shadow-sm" role="tablist">
          {(['pickup', 'deposit'] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-10 rounded-lg text-sm font-semibold ${tab === k ? 'bg-brand-700 text-white' : 'text-slate-600'}`}>
              {k === 'pickup' ? 'Serah terima' : 'Setoran'}
            </button>
          ))}
        </div>
      )}

      <div className="card mt-3 grid grid-cols-2 gap-2 p-3">
        {role === 'aggregator' && (
          <>
            {tab === 'pickup' && (
              <div className="col-span-2">
                <label className="label" htmlFor="f-ws">Bengkel</label>
                <select id="f-ws" className="input" value={ws} onChange={(e) => setWs(e.target.value)}>
                  <option value="">Semua bengkel</option>
                  {workshops.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="col-span-2">
              <label className="label" htmlFor="f-col">Pengepul</label>
              <select id="f-col" className="input" value={col} onChange={(e) => setCol(e.target.value)}>
                <option value="">Semua pengepul</option>
                {collectors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        <div>
          <label className="label" htmlFor="f-from">Dari tanggal</label>
          <input id="f-from" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="f-to">Sampai tanggal</label>
          <input id="f-to" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {tab === 'pickup' ? (
        <>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="card p-3">
              <p className="text-xs text-slate-600">Total tercatat</p>
              <p className="font-display text-xl font-bold">{fmtL(total)}</p>
              <p className="text-[11px] text-slate-500">{filteredPickups.length} serah terima</p>
            </div>
            <div className="card p-3">
              <p className="text-xs text-slate-600">Per bulan</p>
              {perMonth.length === 0 && <p className="text-sm">–</p>}
              {perMonth.map(([k, v]) => (
                <p key={k} className="flex justify-between text-sm">
                  <span>{k}</span> <b>{fmtL(v)}</b>
                </p>
              ))}
            </div>
          </div>
          <div className="card mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">Waktu</th>
                  <th className="px-3 py-2 font-semibold">{isWorkshop ? 'Pengepul' : 'Bengkel'}</th>
                  <th className="px-3 py-2 text-right font-semibold">Volume</th>
                  <th className="px-3 py-2 font-semibold">Jenis</th>
                  <th className="px-3 py-2 font-semibold">Ke pengolah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPickups.slice(0, 200).map((p) => (
                  <tr key={p.id} className="hover:bg-brand-50/50">
                    <td className="whitespace-nowrap px-3 py-2">
                      <Link to={`/app/bukti/${p.id}`} className="font-semibold text-brand-700 underline-offset-2 hover:underline">
                        {fmtDateTime(p.createdAt)}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{isWorkshop ? cName(p.collectorId).replace(' (Demo)', '') : p.workshopName.replace('Bengkel ', '')}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{p.volumeL} L</td>
                    <td className="px-3 py-2">{OIL_LABEL[p.oilType]}</td>
                    <td className="px-3 py-2 text-xs">{p.depositId ? <span className="font-semibold text-ok-800">Sudah</span> : <span className="text-slate-500">Belum</span>}</td>
                  </tr>
                ))}
                {filteredPickups.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                      Tidak ada data untuk filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="card mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Waktu</th>
                <th className="px-3 py-2 font-semibold">Pengepul</th>
                <th className="px-3 py-2 text-right font-semibold">Dokumen → diterima</th>
                <th className="px-3 py-2 text-right font-semibold">Selisih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDeposits.map((d) => {
                const c = checkDeposit(d, pickups);
                return (
                  <tr key={d.id}>
                    <td className="whitespace-nowrap px-3 py-2">
                      <Link to={`/app/setoran/${d.id}`} className="font-semibold text-brand-700 hover:underline">
                        {fmtDateTime(d.createdAt)}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{cName(d.collectorId).replace(' (Demo)', '')}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {c.declaredL} → {d.receivedL} L
                    </td>
                    <td className={`px-3 py-2 text-right font-bold tabular-nums ${c.leak ? 'text-red-700' : 'text-ok-800'}`}>{c.gapPct.toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!isWorkshop && (
        <button className="btn-primary mt-3 w-full" onClick={exportCsv}>
          <Download size={18} /> Ekspor CSV ({tab === 'pickup' ? filteredPickups.length : filteredDeposits.length} baris)
        </button>
      )}
      <p className="mt-2 text-[11px] text-slate-500">Data sejak {pickups.length ? fmtDate(pickups[pickups.length - 1].createdAt) : '–'}.</p>
    </div>
    </ProGate>
  );
}
