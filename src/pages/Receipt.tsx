import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Factory, MessageCircle, Printer, ShieldCheck, Store, Truck } from 'lucide-react';
import { useApp } from '../store/useApp';
import { QrImage } from '../components/Qr';
import { checkDeposit } from '../lib/ledger';
import { fmtDateTime, fmtL, OIL_LABEL } from '../lib/format';
import type { Collector, Pickup } from '../lib/types';
import { LeakBadge } from './Ledger';

export function receiptText(p: Pickup, collector: Collector | undefined): string {
  return [
    '*BUKTI SERAH TERIMA OLI BEKAS — OILINK*',
    `No: ${p.id}`,
    `Waktu: ${fmtDateTime(p.createdAt)}`,
    `Bengkel: ${p.workshopName}`,
    `Pengepul: ${collector?.name ?? p.collectorId}`,
    `Volume: ${p.volumeL} L`,
    `Jenis oli: ${OIL_LABEL[p.oilType]}`,
    p.note ? `Catatan: ${p.note}` : '',
    '',
    'Simpan pesan ini sebagai bukti serah terima limbah B3. (Prototype — data demo)',
  ]
    .filter((l, i, arr) => l !== '' || arr[i - 1] !== '')
    .join('\n');
}

const receiptQrValue = (p: Pickup) => `OILINK-ST|${p.id}|${new Date(p.createdAt).toISOString()}|${p.workshopId}|${p.collectorId}|${p.volumeL}L`;

function Chain({ steps }: { steps: { Icon: typeof Store; title: string; sub: string; done: boolean; href?: string }[] }) {
  return (
    <ol className="card p-4">
      {steps.map((s, i) => (
        <li key={s.title} className="relative flex gap-3 pb-4 last:pb-0">
          {i < steps.length - 1 && <span className={`absolute left-[17px] top-9 h-[calc(100%-28px)] w-0.5 ${steps[i + 1].done ? 'bg-ok-500' : 'bg-slate-200'}`} />}
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${s.done ? 'bg-ok-500 text-white' : 'border-2 border-dashed border-slate-300 text-slate-400'}`}>
            <s.Icon size={16} />
          </span>
          <div>
            <p className="text-sm font-bold">{s.title}</p>
            {s.href ? (
              <Link to={s.href} className="text-xs text-brand-700 underline">
                {s.sub}
              </Link>
            ) : (
              <p className="text-xs text-slate-600">{s.sub}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function DocHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex items-center gap-2 bg-brand-700 px-4 py-3 text-white">
      <ShieldCheck size={20} className="text-accent-400" />
      <div>
        <p className="text-xs font-semibold opacity-90">{sub}</p>
        <p className="font-display font-bold">{title}</p>
      </div>
    </div>
  );
}

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-slate-100 border-t border-slate-100 px-4 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 py-2">
          <dt className="text-slate-600">{k}</dt>
          <dd className="text-right font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Bukti serah terima bengkel → pengepul. */
export default function Receipt() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const p = useApp((s) => s.pickups.find((x) => x.id === id));
  const ws = useApp((s) => s.workshops.find((w) => w.id === p?.workshopId));
  const collector = useApp((s) => s.collectors.find((c) => c.id === p?.collectorId));
  const deposit = useApp((s) => s.deposits.find((d) => d.id === p?.depositId));
  const aggregator = useApp((s) => s.aggregator);

  if (!p) return <p className="card p-4">Bukti tidak ditemukan.</p>;

  return (
    <div>
      <button className="btn-ghost no-print -ml-3 mb-1" onClick={() => nav(-1)}>
        <ArrowLeft size={18} /> Kembali
      </button>
      <div className="card overflow-hidden">
        <DocHeader title="Bukti serah terima" sub="Digital Waste Passport · bengkel → pengepul" />
        <div className="flex flex-col items-center p-4">
          <QrImage value={receiptQrValue(p)} size={170} alt={`QR bukti serah terima ${p.id}`} />
          <p className="mt-2 font-mono text-sm font-bold">{p.id}</p>
        </div>
        <Rows
          rows={[
            ['Waktu', fmtDateTime(p.createdAt)],
            ['Bengkel', p.workshopName],
            ['Kode drum', ws?.drumCode ?? '-'],
            ['Pengepul', collector?.name ?? p.collectorId],
            ['Volume', fmtL(p.volumeL)],
            ['Jenis oli', OIL_LABEL[p.oilType]],
            ...(p.note ? ([['Catatan', p.note]] as [string, string][]) : []),
          ]}
        />
      </div>

      <div className="no-print mt-3 grid grid-cols-1 gap-2">
        <a className="btn-primary" target="_blank" rel="noreferrer" href={`https://wa.me/${ws?.phone ?? ''}?text=${encodeURIComponent(receiptText(p, collector))}`}>
          <MessageCircle size={18} /> Kirim bukti ke bengkel via WhatsApp
        </a>
        <button className="btn-secondary" onClick={() => window.print()}>
          <Printer size={18} /> Unduh / cetak (PDF)
        </button>
      </div>

      <h2 className="mb-2 mt-6 text-base font-bold">Rantai serah terima</h2>
      <Chain
        steps={[
          { Icon: Store, title: 'Bengkel', sub: p.workshopName, done: true },
          { Icon: Truck, title: 'Pengepul lokal', sub: `${collector?.name ?? '-'} · ${fmtDateTime(p.createdAt)}`, done: true },
          {
            Icon: Factory,
            title: 'Pengumpul berizin',
            sub: deposit ? `${aggregator.name} · ${fmtDateTime(deposit.createdAt)} (${deposit.id})` : 'Belum disetor — masih di pengepul',
            done: !!deposit,
            href: deposit ? `/app/setoran/${deposit.id}` : undefined,
          },
        ]}
      />
    </div>
  );
}

/** Dokumen setoran pengepul → pengumpul berizin. */
export function DepositReceipt() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const d = useApp((s) => s.deposits.find((x) => x.id === id));
  const pickups = useApp((s) => s.pickups);
  const collector = useApp((s) => s.collectors.find((c) => c.id === d?.collectorId));
  const aggregator = useApp((s) => s.aggregator);
  if (!d) return <p className="card p-4">Dokumen setoran tidak ditemukan.</p>;
  const chk = checkDeposit(d, pickups);
  const items = pickups.filter((p) => d.pickupIds.includes(p.id));

  return (
    <div>
      <button className="btn-ghost no-print -ml-3 mb-1" onClick={() => nav(-1)}>
        <ArrowLeft size={18} /> Kembali
      </button>
      <div className="card overflow-hidden">
        <DocHeader title="Dokumen setoran" sub="Digital Waste Passport · pengepul → pengumpul berizin" />
        <div className="flex flex-col items-center p-4">
          <QrImage value={`OILINK-SR|${d.id}|${d.collectorId}|${chk.declaredL}L|${d.receivedL}L`} size={150} alt={`QR dokumen setoran ${d.id}`} />
          <p className="mt-2 font-mono text-sm font-bold">{d.id}</p>
          <div className="mt-2">
            <LeakBadge gapPct={chk.gapPct} leak={chk.leak} />
          </div>
        </div>
        <Rows
          rows={[
            ['Waktu', fmtDateTime(d.createdAt)],
            ['Pengepul', collector?.name ?? d.collectorId],
            ['Penerima', aggregator.name],
            ['Menurut dokumen', fmtL(chk.declaredL)],
            ['Diterima (diukur)', fmtL(d.receivedL)],
            ['Selisih', `${fmtL(chk.gapL)} (${chk.gapPct.toFixed(1)}%)`],
            ...(d.note ? ([['Catatan', d.note]] as [string, string][]) : []),
          ]}
        />
        <div className="border-t border-slate-100 p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Serah terima dalam setoran ini ({items.length})</p>
          <ul className="space-y-1 text-sm">
            {items.map((p) => (
              <li key={p.id} className="flex justify-between gap-2">
                <Link to={`/app/bukti/${p.id}`} className="truncate text-brand-700 underline-offset-2 hover:underline">
                  {p.workshopName}
                </Link>
                <span className="tabular-nums">{fmtL(p.volumeL)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <button className="btn-secondary no-print mt-3 w-full" onClick={() => window.print()}>
        <Printer size={18} /> Cetak / simpan PDF
      </button>
    </div>
  );
}
