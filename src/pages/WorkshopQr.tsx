import { Download, Printer } from 'lucide-react';
import { useApp } from '../store/useApp';
import { QrImage, drumQrValue, qrDataUrl } from '../components/Qr';
import { Wordmark } from '../components/ui';
import { useActiveWorkshopId, WorkshopPicker } from './WorkshopHome';

/** Stiker QR drum yang bisa diunduh / dicetak. */
export default function WorkshopQr() {
  const id = useActiveWorkshopId();
  const w = useApp((s) => s.workshops.find((x) => x.id === id));
  if (!w) return null;

  const download = async () => {
    const url = await qrDataUrl(drumQrValue(w.drumCode), 800);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-drum-${w.drumCode}.png`;
    a.click();
  };

  return (
    <div>
      <WorkshopPicker />
      <h1 className="no-print mt-4 text-xl font-bold">QR drum</h1>
      <p className="no-print text-sm text-slate-600">Tempel stiker ini di drum. Bengkel scan untuk lapor isi; pengepul scan saat serah terima.</p>

      <div className="card mx-auto mt-4 flex max-w-xs flex-col items-center border-2 border-brand-700 p-5 text-center print:mt-0 print:shadow-none">
        <Wordmark className="text-2xl" />
        <p className="mt-1 text-xs font-semibold text-slate-600">Drum oli bekas — limbah B3</p>
        <div className="mt-3">
          <QrImage value={drumQrValue(w.drumCode)} size={210} alt={`QR drum ${w.drumCode}`} />
        </div>
        <p className="mt-2 font-mono text-lg font-bold">{w.drumCode}</p>
        <p className="text-sm font-semibold">{w.name}</p>
        <p className="mt-2 rounded-md bg-accent-500 px-2 py-1 text-[11px] font-bold text-slate-900">Scan untuk lapor isi / serah terima</p>
      </div>

      <div className="no-print mt-4 grid grid-cols-2 gap-2">
        <button className="btn-secondary" onClick={download}>
          <Download size={16} /> Unduh PNG
        </button>
        <button className="btn-primary" onClick={() => window.print()}>
          <Printer size={16} /> Cetak stiker
        </button>
      </div>
    </div>
  );
}
