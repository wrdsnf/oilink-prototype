import { Link, useNavigate } from 'react-router-dom';
import { PLANS, PRICING, rupiah } from '../lib/pricing';
import { ArrowLeft, ArrowRight, Check, Factory, QrCode, Radio, Store, Truck, X } from 'lucide-react';
import { drumSpecFor } from '../lib/volume';
import { Note, SectionTitle } from '../components/ui';

export default function About() {
  const nav = useNavigate();
  const d = drumSpecFor(200);
  const chain = [
    { Icon: Store, t: 'Bengkel', s: 'lapor isi via QR / sensor' },
    { Icon: Truck, t: 'Pengepul lokal', s: 'scan QR saat jemput' },
    { Icon: Factory, t: 'Pengumpul berizin', s: 'terima & olah resmi' },
  ];
  return (
    <div>
      <button className="btn-ghost -ml-3" onClick={() => nav(-1)}>
        <ArrowLeft size={18} /> Kembali
      </button>
      <h1 className="text-xl font-bold">Tentang OILINK</h1>
      <p className="mt-1 text-sm text-slate-700">
        Sistem pelacakan oli bekas dua lapis yang mencatat setiap liter dari bengkel sampai ke pengolah resmi, supaya oli bekas tidak bocor jadi bahan oli palsu atau mencemari lingkungan.
      </p>

      <SectionTitle>Rantai yang dilacak</SectionTitle>
      <div className="card p-4">
        <ol className="flex items-stretch justify-between gap-1">
          {chain.map((c, i) => (
            <li key={c.t} className="flex flex-1 items-center gap-1">
              <div className="flex flex-1 flex-col items-center text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-white">
                  <c.Icon size={22} aria-hidden />
                </span>
                <p className="mt-1 text-xs font-bold">{c.t}</p>
                <p className="text-[10px] leading-tight text-slate-600">{c.s}</p>
              </div>
              {i < chain.length - 1 && <ArrowRight size={18} className="shrink-0 text-accent-500" aria-hidden />}
            </li>
          ))}
        </ol>
        <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
          Setiap perpindahan = <b>serah terima</b> (Digital Waste Passport). <b>Neraca liter</b> membandingkan liter yang diambil pengepul dengan yang ia setor; selisih &gt; 10% ditandai
          "Potensi kebocoran".
        </p>
      </div>

      <SectionTitle>Dua lapis pelacakan</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card p-4">
          <p className="flex items-center gap-2 font-bold">
            <QrCode size={18} className="text-brand-700" /> Lapis QR — semua bengkel
          </p>
          <p className="mt-1 text-sm text-slate-700">
            Stiker QR di setiap drum. Bengkel lapor isi (¼ / ½ / ¾ / penuh) dan minta jemput; pengepul scan saat menjemput. Isi drum di antara laporan diestimasi dari laju rata-rata (±175 L/bulan).
          </p>
        </div>
        <div className="card p-4">
          <p className="flex items-center gap-2 font-bold">
            <Radio size={18} className="text-brand-700" /> Lapis IoT — bengkel besar
          </p>
          <p className="mt-1 text-sm text-slate-700">
            Bengkel ±600 L/bulan dipasangi sensor ultrasonik + ESP32. Isi drum terukur otomatis, ada prediksi penuh, dan laporan limbah B3 triwulan tersusun otomatis.
          </p>
        </div>
      </div>

      <SectionTitle>Posisi dibanding yang sudah ada</SectionTitle>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className="px-3 py-2 font-semibold"> </th>
              <th className="px-3 py-2 font-semibold">Bengkel → truk</th>
              <th className="px-3 py-2 font-semibold">Truk → pengolah</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {[
              { n: 'Pengepul manual', a: false, b: false, note: 'tanpa jejak' },
              { n: 'Festronik / Silacak', a: false, b: true, note: 'mulai dari truk' },
              { n: 'OILINK', a: true, b: true, note: 'mulai dari bengkel' },
            ].map((r) => (
              <tr key={r.n} className={r.n === 'OILINK' ? 'bg-ok-50 font-semibold' : ''}>
                <td className="px-3 py-2">
                  {r.n}
                  <span className="block text-[11px] font-normal text-slate-500">{r.note}</span>
                </td>
                {[r.a, r.b].map((v, i) => (
                  <td key={i} className="px-3 py-2">
                    {v ? <Check size={18} className="text-ok-700" aria-label="tercatat" /> : <X size={18} className="text-red-600" aria-label="tidak tercatat" />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SectionTitle>Model bisnis</SectionTitle>
      <div className="card p-4 text-sm text-slate-700">
        <p>
          Yang membayar adalah <b>pengepul oli bekas</b>: paket Basic {rupiah(PLANS.basic.monthly)}/bulan (maks. {PLANS.basic.maxWorkshops} bengkel) atau Pro {rupiah(PLANS.pro.monthly)}/bulan (termasuk{' '}
          {PLANS.pro.includedWorkshops} bengkel, +{rupiah(PRICING.extraWorkshopMonthly)}/bulan per bengkel tambahan), plus pemasangan {rupiah(PRICING.installFeePerWorkshop)} per bengkel. Bengkel, pengumpul
          berizin, dan produsen pelumas memakai OILINK gratis.
        </p>
        <Link to="/app/tagihan" className="mt-2 inline-block font-semibold text-brand-700 underline">
          Lihat paket & simulasi biaya
        </Link>
      </div>

      <SectionTitle>Cara kerja sensor ultrasonik</SectionTitle>
      <div className="card p-4">
        <svg viewBox="0 0 320 170" className="mb-3 w-full" role="img" aria-label="Diagram sensor di atas drum">
          <rect x="40" y="14" width="60" height="18" rx="4" fill="#0B2A66" />
          <text x="70" y="27" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">Sensor</text>
          <rect x="30" y="34" width="80" height="126" rx="6" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
          <rect x="31" y="92" width="78" height="67" fill="#1FA3A0" opacity=".85" />
          <line x1="70" y1="34" x2="70" y2="92" stroke="#b45309" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="120" y1="34" x2="120" y2="92" stroke="#b45309" strokeWidth="2" />
          <text x="126" y="66" fontSize="11" fill="#92400e" fontWeight="700">jarak (distance_cm)</text>
          <line x1="120" y1="92" x2="120" y2="160" stroke="#0B2A66" strokeWidth="2" />
          <text x="126" y="130" fontSize="11" fill="#0B2A66" fontWeight="700">tinggi oli</text>
          <text x="126" y="146" fontSize="10" fill="#334155">= tinggi drum − (jarak − offset)</text>
        </svg>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>Sensor (mis. JSN-SR04T, tahan cipratan) di tutup drum mengukur jarak ke permukaan oli.</li>
          <li>Tinggi oli = tinggi drum − (jarak − offset sensor ±{d.sensorOffsetCm} cm).</li>
          <li>
            Drum silinder tegak: <b>liter = kapasitas × tinggi oli ÷ tinggi drum</b>. Contoh drum 200 L, tinggi {d.heightCm} cm: jarak 41 cm → tinggi oli 57 cm → 150 L.
          </li>
        </ol>
      </div>

      <div className="mt-4">
        <Note tone="warn">
          Ini prototype. <b>Semua data disimulasikan</b> di browser Anda. Semua nama bengkel, pengepul, pengumpul, dan merek pelumas adalah fiktif. Data tersimpan di localStorage browser ini.
        </Note>
      </div>
    </div>
  );
}
