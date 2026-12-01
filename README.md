# OILINK — Prototype Aplikasi (v2)

**OILINK adalah sistem pelacakan oli bekas dua lapis yang mencatat setiap liter dari bengkel sampai ke pengolah resmi**, supaya oli bekas tidak bocor jadi bahan oli palsu atau mencemari lingkungan.

> Prototype untuk demo lomba bisnis INTION 3.0. **Semua data disimulasikan** di browser — tanpa backend, login, pembayaran, atau hardware sungguhan. Semua nama bengkel, pengepul, pengumpul, dan merek pelumas adalah **fiktif**.

## Masalah

- Bengkel tidak tahu siapa pengepulnya; penjemputan ±2 bulan sekali tanpa catatan.
- Hanya **±10%** oli bekas yang sampai ke pengolah resmi.
- Sistem pemerintah (Festronik/Silacak) baru mencatat dari truk — rantai **bengkel → truk** tidak tercatat.

## Konsep

**Dua lapis pelacakan**
1. **Lapis QR (semua bengkel):** stiker QR di drum. Bengkel lapor isi (¼ / ½ / ¾ / penuh) dan minta jemput; pengepul scan QR saat menjemput → serah terima tercatat. Isi drum di antara laporan diestimasi dari laju rata-rata.
2. **Lapis IoT (bengkel besar, ±600 L/bulan):** sensor ultrasonik + ESP32 mengukur isi drum otomatis (`distance_cm → liter`), ada prediksi penuh dan laporan limbah B3 otomatis.

**Rantai yang dilacak:** `Bengkel → Pengepul lokal → Pengumpul/pengolah berizin`. Setiap perpindahan = serah terima (Digital Waste Passport).

**Neraca liter (mass balance):** liter yang diambil pengepul dari bengkel dibandingkan dengan liter yang ia setor ke pengumpul berizin. Selisih > 10% → **"Potensi kebocoran"**.

## Peran di aplikasi

| Peran | Yang dilihat/dilakukan | Bayar |
|---|---|---|
| **Pengumpul berizin** (pengguna utama) | Ringkasan pasokan, peta semua bengkel, neraca liter per pengepul, optimasi rute & penugasan, prediksi penuh, riwayat + CSV | Dashboard Rp1 jt/bulan (uji coba gratis 2–3 bulan) |
| **Pengepul lokal** (mitra) | Siap jemput, rute + Google Maps, scan QR → bukti serah terima, setor ke pengumpul, badge mitra terverifikasi | Gratis |
| **Bengkel kecil** | Lapor isi via QR, minta jemput, info pengepul resmi & jadwal, bukti serah terima, QR drum | QR Rp15–20 rb/bulan |
| **Bengkel besar** | Semua fitur bengkel kecil + sensor otomatis, grafik 14 hari, prediksi, **laporan limbah B3 triwulan** | Sensor Rp75 rb/bulan + aktivasi, laporan B3 Rp75 rb/bulan |
| **Produsen pelumas** (sponsor) | Dashboard agregat: % oli tertelusur, liter per kabupaten, tren bulanan, jumlah bengkel | Sponsor ±Rp10 rb per bengkel/bulan |

Peran dipilih di halaman pembuka dan bisa diganti cepat lewat pilihan peran di header.

## Data demo (DIY)

- 1 pengumpul berizin: *PT Daur Oli Nusantara (Demo)* — status uji coba gratis, sisa 47 hari.
- 3 pengepul mitra: pick-up 600 L (Bantul), motor + jeriken 120 L (Kota Yogyakarta), pick-up box 800 L (Sleman).
- 18 bengkel di Sleman, Bantul, dan Kota Yogyakarta: 13 bengkel kecil (QR, drum 100 L, ±175 L/bulan) dan 5 bengkel besar (sensor, drum 200 L, ±600–800 L/bulan, satu sensor offline).
- Riwayat 3 bulan: serah terima bengkel → pengepul dan setoran mingguan pengepul → pengumpul. **UD Mitra Oli Sleman (Demo)** sengaja dibuat menyetor ±25% lebih sedikit supaya "Potensi kebocoran" terlihat.

## Stack

Vite + React 18 + TypeScript (strict) · Tailwind CSS v4 · React Router · Leaflet + OpenStreetMap · qrcode + html5-qrcode · Recharts · Zustand (persist ke localStorage, versi store 2 — data v1 otomatis di-reset) · vite-plugin-pwa · Vitest.

## Struktur

```
src/
  lib/              logika murni + unit test
    volume.ts         jarak sensor (cm) ⇄ liter
    prediction.ts     regresi linear & prediksi mencapai ambang
    route.ts          haversine, nearest-neighbor, 2-opt, pemecahan trip, URL Google Maps
    estimate.ts       estimasi isi drum bengkel QR dari laporan terakhir + laju
    ledger.ts         neraca liter per pengepul & tanda potensi kebocoran
    b3report.ts       agregasi serah terima per triwulan + batas lapor
    lib.test.ts, v2.test.ts
  data/
    seed.ts           data demo DIY (bengkel, pengepul, pengumpul, riwayat 3 bulan)
    sensorSource.ts   interface SensorSource + SimulatedSensorSource
  store/            Zustand store (peran, pickup, setoran, notifikasi), data turunan
  components/       Layout + nav per peran, UI kit, peta, QR, grafik sensor
  pages/            Landing, AggregatorHome, Ledger, MapPage, RoutePage, CollectorHome, Handover,
                    Deposit, Receipt, WorkshopHome, WorkshopQr, B3Report, SponsorHome, History,
                    Pricing, Notifications, Settings, About
```

## Menjalankan lokal

Butuh Node.js 18+ (diuji dengan Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit test (Vitest)
npm run build      # type-check + build produksi ke dist/
npm run preview    # menjalankan hasil build (cek PWA)
```

Kamera untuk scan QR hanya jalan di **HTTPS** atau `localhost`. Di HP, pakai hasil deploy Vercel — atau ketik kode drum manual (mis. `OIL-YK-002`).

## Deploy ke Vercel

Repo ini sudah terhubung ke GitHub. Di https://vercel.com → **Add New… → Project** → pilih repo → **Deploy** (Vite terdeteksi otomatis: build `npm run build`, output `dist`). Setiap `git push` ke `main` akan deploy ulang otomatis. `vercel.json` berisi rewrite SPA supaya refresh di `/app/...` tidak 404.

## Skenario demo 3 menit

Sebelum mulai: ⚙ Pengaturan → **Reset data demo**.

1. **(0:00) Bengkel kecil** — halaman pembuka → *Bengkel kecil*. Tekan **Penuh** di "Lapor isi drum" (seolah dari scan stiker QR), lalu **Minta jemput**. Tunjukkan kartu "Pengepul resmi bengkel Anda" — menjawab masalah "bengkel tidak tahu siapa pengepulnya".
2. **(0:30) Pengepul lokal** — ganti peran ke *Pengepul lokal*, pilih pengepul bengkel tadi (mis. *Pengepul Motor Kota Lestari*). Lonceng berisi "minta jemput". Buka **Rute** → *Pilih yang siap* → rute optimal + **Buka di Google Maps**.
3. **(1:00) Scan QR** — tab **Scan QR** → *Mulai serah terima* → scan QR drum (atau tombol *Demo: pakai kode*) → simpan → **bukti serah terima ber-QR**, *Kirim bukti ke bengkel via WhatsApp*.
4. **(1:30) Setor** — tab **Setor** → buat dokumen setoran ke pengumpul berizin.
5. **(1:50) Pengumpul berizin** — ganti peran. Tunjukkan liter tertelusur, lalu kartu merah **"Potensi kebocoran"** → **Neraca**: UD Mitra Oli Sleman menyetor ±25% lebih sedikit dari yang diambil. (Juri bisa memicu sendiri lewat ⚙ → *Simulasikan kebocoran*.)
6. **(2:20) Bengkel besar** — ganti peran. Ilustrasi drum + `distance_cm` → liter dari sensor, grafik 14 hari, prediksi penuh. Tab **Laporan B3** → laporan triwulan + pengingat batas lapor → **Unduh CSV / Cetak PDF**.
7. **(2:45) Produsen pelumas** — ganti peran. **% oli tertelusur** sampai pengolah resmi (vs ±10% nasional), liter per kabupaten, tren bulanan.

Tips: siapkan HP kedua yang membuka tab **QR Drum** (peran bengkel) untuk di-scan secara live.

## Cara kerja sensor (ringkas)

Sensor ultrasonik di tutup drum mengukur **jarak ke permukaan oli** (`distance_cm`).

```
tinggi_oli = tinggi_drum − (distance_cm − offset_sensor)
liter      = kapasitas × tinggi_oli / tinggi_drum      (drum silinder tegak)
```

Contoh drum 200 L, tinggi 76 cm, offset 22 cm: `distance_cm = 41` → tinggi oli 57 cm → **150 L**.

## Rencana integrasi ESP32

UI hanya bergantung pada interface `SensorSource` (`src/data/sensorSource.ts`):

```ts
interface SensorReading { sensor_id: string; distance_cm: number; timestamp: number }
interface SensorSource {
  readonly kind: 'simulated' | 'live';
  subscribe(onReadings: (readings: SensorReading[], clock: number) => void): () => void;
}
```

Saat ini dipakai `SimulatedSensorSource` (hanya untuk bengkel besar). Untuk data sungguhan:

**1. Hardware** — ESP32 + **JSN-SR04T** (tahan cipratan) di tutup drum. Tiap 10–15 menit: ukur jarak (median 5 bacaan), kirim lewat Wi-Fi bengkel (atau modul GSM), lalu deep-sleep.

**2. Payload** (HTTPS POST)
```json
{ "sensor_id": "OIL-YK-014", "distance_cm": 41.3, "timestamp": "2026-12-01T08:15:00Z", "battery_v": 3.92, "rssi": -67 }
```

**3. Backend — Supabase**
```sql
create table devices (
  sensor_id   text primary key,
  workshop_id text not null,
  api_key_hash text not null,          -- API key per perangkat
  drum_capacity_l int not null,
  drum_height_cm numeric not null,
  sensor_offset_cm numeric not null default 22
);

create table readings (
  id          bigint generated always as identity primary key,
  sensor_id   text not null references devices(sensor_id),
  distance_cm numeric(6,1) not null check (distance_cm between 0 and 400),
  battery_v   numeric(4,2),
  rssi        int,
  measured_at timestamptz not null,
  received_at timestamptz not null default now()
);
create index on readings (sensor_id, measured_at desc);
alter table readings enable row level security;
```
ESP32 tidak memegang service key. Ia memanggil **Edge Function** `/ingest` dengan header `x-device-key`; function memverifikasi hash API key di tabel `devices`, lalu `insert` ke `readings`.

```
POST https://<project>.functions.supabase.co/ingest
x-device-key: <key-perangkat>
Content-Type: application/json

{"sensor_id":"OIL-YK-014","distance_cm":41.3,"timestamp":"2026-12-01T08:15:00Z"}
```

**4. Frontend** — buat `SupabaseSensorSource implements SensorSource` yang berlangganan **Supabase Realtime** (`postgres_changes` pada `readings`, event `INSERT`) lalu ganti satu baris di `src/components/SimulatorRunner.tsx`:

```ts
const source: SensorSource = new SupabaseSensorSource(supabaseClient);
```

Konversi jarak → liter, ambang, notifikasi, prediksi, neraca, dan rute tetap memakai kode yang sama.

Langkah berikutnya: tabel `pickups` & `deposits` di server (dengan tanda tangan digital tiap pihak), login per peran (Supabase Auth), push notification / WhatsApp API, routing jalan sungguhan (OSRM), dan integrasi ke Festronik/Silacak.
