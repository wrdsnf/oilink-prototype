import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckSquare, Factory, PackageCheck, Square } from 'lucide-react';
import { useApp } from '../store/useApp';
import { checkDeposit } from '../lib/ledger';
import { fmtDateTime, fmtL } from '../lib/format';
import { Note, SectionTitle } from '../components/ui';
import { CollectorPicker } from './CollectorHome';

export default function Deposit() {
  const nav = useNavigate();
  const collectorId = useApp((s) => s.activeCollectorId);
  const aggregator = useApp((s) => s.aggregator);
  const allPickups = useApp((s) => s.pickups);
  const deposits = useApp((s) => s.deposits);
  const addDeposit = useApp((s) => s.addDeposit);
  const pending = useMemo(() => allPickups.filter((p) => p.collectorId === collectorId && !p.depositId), [allPickups, collectorId]);
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  const chosen = pending.filter((p) => !unchecked.has(p.id));
  const declared = chosen.reduce((a, p) => a + p.volumeL, 0);
  const [received, setReceived] = useState('');
  const [note, setNote] = useState('');
  const recv = received === '' ? declared : Number(received);
  const valid = chosen.length > 0 && Number.isFinite(recv) && recv > 0;
  const mine = deposits.filter((d) => d.collectorId === collectorId).slice(0, 8);

  const toggle = (id: string) =>
    setUnchecked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div>
      <h1 className="text-xl font-bold">Setor ke pengumpul berizin</h1>
      <p className="text-sm text-slate-600">Gabungkan beberapa serah terima jadi satu dokumen setoran ke {aggregator.name}. Dokumen ini dipakai untuk neraca liter.</p>
      <div className="mt-3">
        <CollectorPicker />
      </div>

      <SectionTitle>Serah terima belum disetor ({pending.length})</SectionTitle>
      {pending.length === 0 ? (
        <p className="card p-4 text-sm text-slate-600">
          Tidak ada oli yang belum disetor. <Link to="/app/serah-terima" className="font-semibold text-brand-700 underline">Jemput dulu di bengkel</Link>.
        </p>
      ) : (
        <>
          <ul className="card divide-y divide-slate-100">
            {pending.map((p) => {
              const on = !unchecked.has(p.id);
              return (
                <li key={p.id}>
                  <button className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left" aria-pressed={on} onClick={() => toggle(p.id)}>
                    {on ? <CheckSquare size={20} className="shrink-0 text-brand-700" /> : <Square size={20} className="shrink-0 text-slate-400" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.workshopName}</span>
                      <span className="text-xs text-slate-600">
                        {fmtDateTime(p.createdAt)} · {p.id}
                      </span>
                    </span>
                    <b className="text-sm">{fmtL(p.volumeL)}</b>
                  </button>
                </li>
              );
            })}
          </ul>

          <form
            className="card mt-3 space-y-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!valid) return;
              const id = addDeposit({ collectorId, pickupIds: chosen.map((p) => p.id), receivedL: Math.round(recv), note: note.trim() });
              nav(`/app/setoran/${id}`, { replace: true });
            }}
          >
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Total menurut dokumen ({chosen.length})</span>
              <b className="font-display text-lg">{fmtL(declared)}</b>
            </div>
            <div>
              <label className="label" htmlFor="recv">Liter diterima di gudang pengumpul (hasil ukur saat bongkar)</label>
              <input id="recv" type="number" className="input text-lg font-bold" placeholder={String(declared)} value={received} onChange={(e) => setReceived(e.target.value)} />
              <p className="mt-1 text-xs text-slate-500">Biasanya sedikit lebih kecil (air/endapan). Selisih &gt; 10% akan ditandai "Potensi kebocoran".</p>
            </div>
            <div>
              <label className="label" htmlFor="dnote">Catatan (opsional)</label>
              <input id="dnote" className="input" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <button className="btn-primary w-full" disabled={!valid}>
              <Factory size={18} /> Buat dokumen setoran
            </button>
          </form>
        </>
      )}

      <SectionTitle>Setoran terakhir</SectionTitle>
      {mine.length === 0 ? (
        <Note>Belum ada setoran.</Note>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {mine.map((d) => {
            const chk = checkDeposit(d, allPickups);
            return (
              <li key={d.id}>
                <Link to={`/app/setoran/${d.id}`} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                  <PackageCheck size={18} className="shrink-0 text-brand-700" />
                  <span className="flex-1">
                    <span className="block font-semibold">{fmtDateTime(d.createdAt)}</span>
                    <span className="text-xs text-slate-600">
                      {fmtL(chk.declaredL)} → {fmtL(d.receivedL)}
                    </span>
                  </span>
                  <span className={`text-xs font-bold ${chk.leak ? 'text-red-700' : 'text-ok-800'}`}>{chk.leak ? 'Selisih besar' : 'Sesuai'}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
