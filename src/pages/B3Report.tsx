import { useMemo, useState } from 'react';
import { AlarmClock, Download, Printer } from 'lucide-react';
import { useApp } from '../store/useApp';
import { aggregateByQuarter, quarterDeadline } from '../lib/b3report';
import { toCsv } from '../lib/misc';
import { fmtDate, fmtDateTime, fmtL, OIL_LABEL } from '../lib/format';
import { Note, Wordmark } from '../components/ui';
import { useActiveWorkshopId, WorkshopPicker } from './WorkshopHome';

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Laporan limbah B3 otomatis per triwulan (bengkel besar). */
export default function B3Report() {
  const id = useActiveWorkshopId();
  const w = useApp((s) => s.workshops.find((x) => x.id === id));
  const allPickups = useApp((s) => s.pickups);
  const deposits = useApp((s) => s.deposits);
  const collectors = useApp((s) => s.collectors);
  const aggregator = useApp((s) => s.aggregator);
  const now = useApp((s) => s.sim.now);
  const reports = useMemo(() => aggregateByQuarter(allPickups.filter((p) => p.workshopId === id)), [allPickups, id]);
  const [sel, setSel] = useState(0);
  const dl = quarterDeadline(now);
  const r = reports[Math.min(sel, reports.length - 1)];
  if (!w) return null;

  const cName = (cid: string) => collectors.find((c) => c.id === cid)?.name ?? cid;
  const receiver = (depositId: string | null) => {
    const d = deposits.find((x) => x.id === depositId);
    return d ? `${aggregator.name} (${fmtDate(d.createdAt)})` : 'Belum diterima (di pengepul)';
  };

  const exportCsv = () => {
    if (!r) return;
    downloadCsv(
      `laporan-b3-${w.drumCode}-${r.quarter.year}-Q${r.quarter.q}.csv`,
      toCsv(
        ['triwulan', 'no_serah_terima', 'tanggal', 'bengkel_penghasil', 'jenis_limbah', 'volume_l', 'pengepul_pengangkut', 'pengumpul_penerima', 'no_setoran'],
        r.items.map((p) => [
          r.quarter.label,
          p.id,
          new Date(p.createdAt).toISOString(),
          w.name,
          `Oli bekas (${OIL_LABEL[p.oilType]})`,
          p.volumeL,
          cName(p.collectorId),
          p.depositId ? aggregator.name : '',
          p.depositId ?? '',
        ]),
      ),
    );
  };

  return (
    <div>
      <WorkshopPicker />
      <div className="no-print mt-4">
        <Note tone={dl.daysLeft <= 14 ? 'danger' : 'warn'}>
          <p className="flex items-center gap-2 font-bold">
            <AlarmClock size={16} /> Batas lapor {dl.quarter.label}: {dl.daysLeft} hari lagi ({fmtDate(dl.due)})
          </p>
          <p className="mt-1 text-xs">Bengkel penghasil limbah B3 wajib melaporkan pengelolaan limbahnya minimal tiap 3 bulan. OILINK menyusunnya otomatis dari serah terima.</p>
        </Note>
      </div>

      <div className="no-print mt-3 flex gap-2 overflow-x-auto" role="tablist" aria-label="Pilih triwulan">
        {reports.map((x, i) => (
          <button
            key={x.quarter.label}
            role="tab"
            aria-selected={i === sel}
            onClick={() => setSel(i)}
            className={`min-h-10 shrink-0 rounded-xl px-3 text-sm font-semibold ${i === sel ? 'bg-brand-700 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}
          >
            {x.quarter.label}
          </button>
        ))}
      </div>

      {!r ? (
        <p className="card mt-3 p-4 text-sm">Belum ada serah terima untuk dilaporkan.</p>
      ) : (
        <>
          <article className="card mt-3 p-4 print:border-0 print:p-0 print:shadow-none">
            <header className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Laporan pengelolaan limbah B3</p>
                <h1 className="text-lg font-bold">{r.quarter.label}</h1>
                <p className="text-sm">{w.name}</p>
                <p className="text-xs text-slate-600">
                  {w.address}, {w.kabupaten}
                </p>
              </div>
              <Wordmark className="text-lg" />
            </header>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[11px] text-slate-600">Total oli bekas</p>
                <p className="font-display font-bold">{fmtL(r.totalL)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[11px] text-slate-600">Serah terima</p>
                <p className="font-display font-bold">{r.count}×</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[11px] text-slate-600">Sampai pengolah</p>
                <p className="font-display font-bold">{r.items.filter((p) => p.depositId).length}/{r.count}</p>
              </div>
            </div>

            <p className="mt-3 text-sm">
              <b>Pengepul pengangkut:</b> {Object.entries(r.byCollector).map(([cid, l]) => `${cName(cid)} (${fmtL(l)})`).join(', ')}
              <br />
              <b>Pengumpul penerima:</b> {aggregator.name} — {aggregator.license}
            </p>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-2 py-1.5 font-semibold">Tanggal</th>
                    <th className="px-2 py-1.5 font-semibold">No. serah terima</th>
                    <th className="px-2 py-1.5 text-right font-semibold">Volume</th>
                    <th className="px-2 py-1.5 font-semibold">Pengepul</th>
                    <th className="px-2 py-1.5 font-semibold">Diterima pengumpul</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {r.items.map((p) => (
                    <tr key={p.id}>
                      <td className="whitespace-nowrap px-2 py-1.5">{fmtDateTime(p.createdAt)}</td>
                      <td className="whitespace-nowrap px-2 py-1.5 font-mono">{p.id}</td>
                      <td className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">{p.volumeL} L</td>
                      <td className="px-2 py-1.5">{cName(p.collectorId).replace(' (Demo)', '')}</td>
                      <td className="px-2 py-1.5">{receiver(p.depositId)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 font-bold">
                    <td className="px-2 py-1.5" colSpan={2}>
                      Total
                    </td>
                    <td className="px-2 py-1.5 text-right">{r.totalL} L</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-slate-500">Disusun otomatis oleh OILINK dari data serah terima ber-QR & sensor IoT, {fmtDateTime(now)}. Prototype — data demo.</p>
          </article>

          <div className="no-print mt-3 grid grid-cols-2 gap-2">
            <button className="btn-secondary" onClick={exportCsv}>
              <Download size={16} /> Unduh CSV
            </button>
            <button className="btn-primary" onClick={() => window.print()}>
              <Printer size={16} /> Cetak / PDF
            </button>
          </div>
        </>
      )}
    </div>
  );
}
