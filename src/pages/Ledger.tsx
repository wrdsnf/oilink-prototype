import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Info, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useLedger } from '../store/derived';
import { checkDeposit, LEAK_THRESHOLD_PCT } from '../lib/ledger';
import { fmtDateTime, fmtL } from '../lib/format';
import { Note, SectionTitle } from '../components/ui';

export function LeakBadge({ gapPct, leak }: { gapPct: number; leak: boolean }) {
  return leak ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
      <ShieldAlert size={12} aria-hidden /> Potensi kebocoran
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-ok-50 px-2 py-0.5 text-xs font-bold text-ok-800">
      <ShieldCheck size={12} aria-hidden /> Wajar {gapPct > 0 ? `(${gapPct.toFixed(1)}%)` : ''}
    </span>
  );
}

export default function Ledger() {
  const ledger = useLedger();
  const collectors = useApp((s) => s.collectors);

  return (
    <div>
      <h1 className="text-xl font-bold">Neraca liter</h1>
      <p className="text-sm text-slate-600">
        Liter yang diambil pengepul dari bengkel vs liter yang disetor ke gudang kita (90 hari terakhir). Selisih &gt; {LEAK_THRESHOLD_PCT}% ditandai potensi kebocoran.
      </p>

      <div className="mt-4 space-y-3">
        {ledger.map((l) => {
          const c = collectors.find((x) => x.id === l.collectorId)!;
          return (
            <Link key={l.collectorId} to={`/app/neraca/${l.collectorId}`} className={`card block p-4 ${l.leak ? 'border-red-300' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold">{c.name}</p>
                  <p className="text-xs text-slate-600">
                    {c.vehicle} {c.capacityL} L · {l.pickups} serah terima · {l.deposits} setoran
                  </p>
                </div>
                <ChevronRight size={18} className="mt-1 shrink-0 text-slate-400" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-[11px] text-slate-600">Diambil</p>
                  <p className="font-display font-bold">{fmtL(l.takenL)}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-[11px] text-slate-600">Disetor</p>
                  <p className="font-display font-bold">{fmtL(l.depositedL)}</p>
                </div>
                <div className={`rounded-lg p-2 ${l.leak ? 'bg-red-50' : 'bg-ok-50'}`}>
                  <p className="text-[11px] text-slate-600">Selisih</p>
                  <p className={`font-display font-bold ${l.leak ? 'text-red-700' : 'text-ok-800'}`}>{l.gapPct.toFixed(1)}%</p>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <LeakBadge gapPct={l.gapPct} leak={l.leak} />
                {l.pendingL > 0 && <span className="text-xs text-slate-500">{fmtL(l.pendingL)} belum disetor</span>}
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-4">
        <Note>
          <p className="flex items-start gap-2">
            <Info size={16} className="mt-0.5 shrink-0" />
            Hanya serah terima yang sudah masuk dokumen setoran yang dihitung, jadi oli yang masih di kendaraan pengepul tidak dianggap bocor. Selisih kecil (2–4%) wajar karena air & endapan.
          </p>
        </Note>
      </div>
    </div>
  );
}

export function LedgerDetail() {
  const { id = '' } = useParams();
  const c = useApp((s) => s.collectors.find((x) => x.id === id));
  const pickups = useApp((s) => s.pickups);
  const deposits = useApp((s) => s.deposits);
  const row = useLedger().find((l) => l.collectorId === id);
  if (!c || !row) return <p className="card p-4">Pengepul tidak ditemukan.</p>;
  const own = deposits.filter((d) => d.collectorId === id);
  const pending = pickups.filter((p) => p.collectorId === id && !p.depositId);

  return (
    <div>
      <Link to="/app/neraca" className="btn-ghost -ml-3 mb-1">
        <ArrowLeft size={18} /> Neraca liter
      </Link>
      <h1 className="text-xl font-bold">{c.name}</h1>
      <p className="text-sm text-slate-600">
        {c.owner} · {c.vehicle} {c.capacityL} L · {c.baseLabel}
      </p>
      <div className="mt-3 flex items-center gap-2">
        <LeakBadge gapPct={row.gapPct} leak={row.leak} />
        <span className="text-sm">
          Selisih <b>{fmtL(row.gapL)}</b> ({row.gapPct.toFixed(1)}%) dalam 90 hari
        </span>
      </div>
      {row.leak && (
        <div className="mt-3">
          <Note tone="danger">
            Pengepul ini menyetor jauh lebih sedikit daripada yang diambil dari bengkel. Sekitar <b>{fmtL(row.gapL)}</b> oli bekas tidak sampai ke pengolah resmi —
            berisiko dijual sebagai bahan oli palsu. Langkah lanjut: audit lapangan & konfirmasi ke bengkel.
          </Note>
        </div>
      )}

      <SectionTitle>Dokumen setoran ({own.length})</SectionTitle>
      <ul className="card divide-y divide-slate-100">
        {own.map((d) => {
          const chk = checkDeposit(d, pickups);
          return (
            <li key={d.id}>
              <Link to={`/app/setoran/${d.id}`} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{fmtDateTime(d.createdAt)}</span>
                  <span className="text-xs text-slate-600">
                    {d.pickupIds.length} serah terima · {fmtL(chk.declaredL)} → diterima {fmtL(d.receivedL)}
                  </span>
                </span>
                <span className={`text-sm font-bold tabular-nums ${chk.leak ? 'text-red-700' : 'text-ok-800'}`}>−{chk.gapPct.toFixed(0)}%</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <SectionTitle>Belum disetor ({pending.length})</SectionTitle>
      {pending.length === 0 ? (
        <p className="card p-4 text-sm text-slate-600">Semua serah terima sudah disetor.</p>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {pending.map((p) => (
            <li key={p.id}>
              <Link to={`/app/bukti/${p.id}`} className="flex justify-between gap-3 px-3 py-2.5 text-sm">
                <span>
                  <span className="block font-semibold">{p.workshopName}</span>
                  <span className="text-xs text-slate-600">{fmtDateTime(p.createdAt)}</span>
                </span>
                <b>{fmtL(p.volumeL)}</b>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
