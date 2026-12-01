import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Marker, useMapEvents } from 'react-leaflet';
import { ArrowLeft, CheckCircle2, Lock, MapPin, Radio, Sparkles } from 'lucide-react';
import { useApp, SUBSCRIBER_ID, type NewWorkshop } from '../store/useApp';
import { useSubscription } from '../store/derived';
import { CANDIDATES } from '../data/seed';
import { calcMonthlyFee, canAddWorkshop, PLANS, PRICING, rupiah } from '../lib/pricing';
import { BaseMap, numberIcon } from '../components/MapParts';
import { Note, SectionTitle } from '../components/ui';
import { QrImage, drumQrValue } from '../components/Qr';
import { OIL_LABEL } from '../lib/format';
import type { Kabupaten, LatLng, OilType } from '../lib/types';

function PointPicker({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

/** Ajakan upgrade saat kuota Basic penuh. */
export function UpgradeCta({ text }: { text: string }) {
  const setPlan = useApp((s) => s.setPlan);
  return (
    <div className="card border-2 border-accent-500 p-4 text-center">
      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-accent-100 text-accent-700">
        <Lock size={20} />
      </div>
      <p className="font-bold">{text}</p>
      <p className="mt-1 text-sm text-slate-600">
        Pro {rupiah(PLANS.pro.monthly)}/bulan sudah termasuk {PLANS.pro.includedWorkshops} bengkel, lalu +{rupiah(PRICING.extraWorkshopMonthly)}/bulan per bengkel tambahan.
      </p>
      <button className="btn-warn mt-3 w-full" onClick={() => setPlan('pro')}>
        <Sparkles size={18} /> Upgrade ke Pro
      </button>
    </div>
  );
}

export default function AddWorkshop() {
  const nav = useNavigate();
  const sub = useSubscription();
  const workshops = useApp((s) => s.workshops);
  const base = useApp((s) => s.collectors.find((c) => c.id === SUBSCRIBER_ID)!);
  const addWorkshop = useApp((s) => s.addWorkshop);
  const usedNames = new Set(workshops.map((w) => w.name));
  const candidates = CANDIDATES.filter((c) => !usedNames.has(c.name));

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [kab, setKab] = useState<Kabupaten>('Sleman');
  const [point, setPoint] = useState<LatLng | null>(null);
  const [cap, setCap] = useState<100 | 200>(100);
  const [oil, setOil] = useState<OilType>('motor');
  const [sensor, setSensor] = useState(false);
  const [dailyL, setDailyL] = useState(5.8);
  const [doneId, setDoneId] = useState<string | null>(null);

  const allowed = canAddWorkshop(sub.plan, sub.workshops);
  const sensorAllowed = sub.plan === 'pro';
  const before = sub.fee;
  const after = calcMonthlyFee(sub.plan, sub.workshops + 1, sub.sensors + (sensor && sensorAllowed ? 1 : 0));
  const delta = after.total - before.total;
  const valid = name.trim().length >= 3 && address.trim().length >= 3 && !!point;
  const done = doneId ? workshops.find((w) => w.id === doneId) : null;

  if (done) {
    return (
      <div>
        <div className="flex items-center gap-2 rounded-xl bg-ok-50 p-3 text-sm text-ok-800">
          <CheckCircle2 size={20} className="shrink-0" />
          <p>
            <b>{done.name}</b> sudah ditambahkan. Stiker QR drum siap dicetak & dipasang.
          </p>
        </div>
        <div className="card mt-4 flex flex-col items-center p-5 text-center">
          <QrImage value={drumQrValue(done.drumCode)} size={200} alt={`QR drum ${done.drumCode}`} />
          <p className="mt-2 font-mono text-lg font-bold">{done.drumCode}</p>
          <p className="text-sm font-semibold">{done.name}</p>
          <p className="text-xs text-slate-600">{done.tier === 'iot' ? 'QR + sensor IoT' : 'Lapis QR'}</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link to={`/app/bengkel/${done.id}`} className="btn-secondary">
            Lihat bengkel
          </Link>
          <Link to="/app/tagihan" className="btn-primary">
            Lihat tagihan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button className="btn-ghost -ml-3 mb-1" onClick={() => nav(-1)}>
        <ArrowLeft size={18} /> Kembali
      </button>
      <h1 className="text-xl font-bold">Tambah bengkel</h1>
      <p className="text-sm text-slate-600">
        Daftarkan bengkel langganan baru. Kuota saat ini: <b>{sub.quotaLabel}</b> ({PLANS[sub.plan].name}).
      </p>

      {!allowed ? (
        <div className="mt-4">
          <UpgradeCta text={`Paket Basic maksimal ${PLANS.basic.maxWorkshops} bengkel — kuota Anda sudah penuh.`} />
        </div>
      ) : (
        <>
          {candidates.length > 0 && (
            <>
              <SectionTitle>Isi cepat dari calon bengkel (demo)</SectionTitle>
              <div className="flex flex-wrap gap-2">
                {candidates.map((c) => (
                  <button
                    key={c.name}
                    className="min-h-10 rounded-xl border border-brand-200 bg-white px-3 text-xs font-semibold text-brand-700"
                    onClick={() => {
                      setName(c.name);
                      setAddress(c.address);
                      setKab(c.kabupaten);
                      setPoint({ lat: c.lat, lng: c.lng });
                      setCap(c.capacityL);
                      setOil(c.oilType);
                      setDailyL(c.dailyL);
                      setSensor(c.capacityL === 200 && sensorAllowed);
                    }}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </>
          )}

          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!valid || !point) return;
              const input: NewWorkshop = { name: name.trim(), address: address.trim(), kabupaten: kab, lat: point.lat, lng: point.lng, capacityL: cap, oilType: oil, sensor: sensor && sensorAllowed, dailyL };
              const r = addWorkshop(input);
              if (r.ok) setDoneId(r.id);
            }}
          >
            <div>
              <label className="label" htmlFor="nw-name">Nama bengkel (fiktif)</label>
              <input id="nw-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="mis. Bengkel Maju Lancar" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="label" htmlFor="nw-addr">Alamat</label>
                <input id="nw-addr" className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Jalan, kecamatan" />
              </div>
              <div>
                <label className="label" htmlFor="nw-kab">Wilayah</label>
                <select id="nw-kab" className="input" value={kab} onChange={(e) => setKab(e.target.value as Kabupaten)}>
                  <option>Sleman</option>
                  <option>Bantul</option>
                  <option>Kota Yogyakarta</option>
                </select>
              </div>
            </div>
            <div>
              <p className="label flex items-center gap-1">
                <MapPin size={12} /> Titik lokasi — ketuk peta
              </p>
              <BaseMap fit={point ? [point] : []} bases={[{ lat: base.lat, lng: base.lng, label: 'Anda', title: `Pangkalan ${base.name}` }]} className="h-56">
                <PointPicker onPick={setPoint} />
                {point && <Marker position={[point.lat, point.lng]} icon={numberIcon('+', '#1FA3A0')} />}
              </BaseMap>
              <p className="mt-1 text-xs text-slate-500">{point ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}` : 'Belum dipilih.'}</p>
            </div>
            <fieldset>
              <legend className="label">Kapasitas drum</legend>
              <div className="grid grid-cols-2 gap-2">
                {([100, 200] as const).map((c) => (
                  <button type="button" key={c} aria-pressed={cap === c} onClick={() => setCap(c)} className={`btn border ${cap === c ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-slate-300 bg-white'}`}>
                    {c} L
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="label">Jenis oli</legend>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(OIL_LABEL) as OilType[]).map((o) => (
                  <button type="button" key={o} aria-pressed={oil === o} onClick={() => setOil(o)} className={`btn border ${oil === o ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-slate-300 bg-white'}`}>
                    {OIL_LABEL[o]}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className={`card flex items-start gap-3 p-3 ${sensorAllowed ? '' : 'opacity-70'}`}>
              <input type="checkbox" className="mt-1 h-5 w-5 accent-[#0B2A66]" checked={sensor && sensorAllowed} disabled={!sensorAllowed} onChange={(e) => setSensor(e.target.checked)} />
              <span className="text-sm">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Radio size={14} /> Pasang sensor IoT <span className="rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-600">OPSIONAL</span>
                  {!sensorAllowed && <Lock size={12} />}
                </span>
                <span className="text-xs text-slate-600">
                  {sensorAllowed ? `Untuk bengkel besar. +${rupiah(PRICING.sensorAddonMonthly)}/bulan per sensor.` : 'Add-on sensor hanya tersedia di paket Pro.'}
                </span>
              </span>
            </label>

            <div className="card border-brand-200 bg-brand-50 p-4 text-sm">
              <p className="font-bold text-brand-800">Ringkasan biaya</p>
              <dl className="mt-2 space-y-1">
                <div className="flex justify-between gap-3">
                  <dt>Pemasangan (sekali bayar)</dt>
                  <dd className="font-semibold">{rupiah(PRICING.installFeePerWorkshop)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Tagihan bulanan</dt>
                  <dd className="font-semibold">
                    {rupiah(before.total)} → {rupiah(after.total)}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 rounded-lg bg-white p-2 text-brand-800">
                {delta > 0 ? (
                  <>
                    Pemasangan <b>{rupiah(PRICING.installFeePerWorkshop)}</b> + tagihan bulanan naik <b>{rupiah(delta)}</b>
                    {after.extraWorkshops > before.extraWorkshops && ` (bengkel ke-${sub.workshops + 1}, di atas ${PLANS[sub.plan].includedWorkshops})`}
                  </>
                ) : (
                  <>
                    Pemasangan <b>{rupiah(PRICING.installFeePerWorkshop)}</b> saja — tagihan bulanan tetap (masih dalam kuota {PLANS[sub.plan].name}).
                  </>
                )}
              </p>
            </div>

            <button type="submit" className="btn-primary min-h-12 w-full" disabled={!valid}>
              Konfirmasi & buat QR drum
            </button>
            {!valid && <p className="-mt-2 text-center text-xs text-slate-500">Isi nama, alamat, dan pilih titik di peta.</p>}
          </form>
          {sub.plan === 'basic' && (
            <div className="mt-4">
              <Note>Setelah bengkel ini, sisa slot Basic: {Math.max(0, PLANS.basic.maxWorkshops - sub.workshops - 1)}.</Note>
            </div>
          )}
        </>
      )}
    </div>
  );
}
