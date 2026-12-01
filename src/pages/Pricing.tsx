import { Check, Gift } from 'lucide-react';
import { Note } from '../components/ui';
import { ROLES } from '../components/roles';
import type { Role } from '../lib/types';

const PLANS: { role: Role; price: string; unit: string; features: string[]; highlight?: boolean }[] = [
  {
    role: 'aggregator',
    price: 'Rp1 jt',
    unit: '/bulan',
    highlight: true,
    features: ['Dashboard pasokan se-wilayah', 'Isi drum semua bengkel (QR + sensor)', 'Neraca liter & tanda potensi kebocoran', 'Optimasi rute & penugasan pengepul', 'Riwayat serah terima + ekspor CSV'],
  },
  { role: 'collector', price: 'Gratis', unit: '', features: ['App lapangan: siap jemput & rute', 'Scan QR serah terima', 'Setor ke pengumpul berizin', 'Badge mitra terverifikasi'] },
  { role: 'workshop-qr', price: 'Rp15–20 rb', unit: '/bulan', features: ['Stiker QR drum', 'Lapor isi ¼ / ½ / ¾ / penuh', 'Minta jemput & info pengepul resmi', 'Bukti serah terima resmi'] },
  {
    role: 'workshop-iot',
    price: 'Rp75 rb',
    unit: '/bulan + aktivasi',
    features: ['Sensor ultrasonik + ESP32', 'Isi drum otomatis & prediksi penuh', 'Add-on laporan limbah B3 otomatis: Rp75 rb/bulan'],
  },
  { role: 'sponsor', price: '±Rp10 rb', unit: 'per bengkel/bulan', features: ['Dashboard agregat program', '% oli tertelusur per wilayah', 'Branding program anti oli palsu'] },
];

export default function Pricing() {
  return (
    <div>
      <h1 className="text-xl font-bold">Paket & Harga</h1>
      <p className="text-sm text-slate-600">Harga per peran. Pengepul lokal gratis supaya mau bergabung dan rantai pelacakan lengkap.</p>
      <div className="mt-3">
        <Note tone="warn">
          <p className="flex items-center gap-2 font-semibold">
            <Gift size={16} /> Uji coba gratis 2–3 bulan untuk pengumpul berizin.
          </p>
        </Note>
      </div>
      <div className="mt-4 space-y-3">
        {PLANS.map((p) => {
          const m = ROLES[p.role];
          return (
            <div key={p.role} className={`card p-4 ${p.highlight ? 'border-2 border-brand-700' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-2 font-bold">
                  <m.Icon size={18} className="text-brand-700" /> {m.label}
                </p>
                <p className="text-right">
                  <span className={`font-display text-lg font-bold ${p.price === 'Gratis' ? 'text-ok-700' : ''}`}>{p.price}</span>
                  <span className="block text-[11px] text-slate-500">{p.unit}</span>
                </p>
              </div>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check size={14} className="mt-1 shrink-0 text-ok-500" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] text-slate-500">Harga indikatif untuk prototype. Tidak ada pembayaran sungguhan di aplikasi ini.</p>
    </div>
  );
}
