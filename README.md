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

## Model bisnis & harga

**Pelanggan yang membayar adalah pengepul oli bekas.** Pengepul berlangganan OILINK untuk mengelola bengkel-bengkel langganannya. Semua angka ada di satu file: [`src/lib/pricing.ts`](src/lib/pricing.ts).

| Komponen | Harga | Keterangan |
|---|---|---|
| Biaya pemasangan | **Rp50.000 per bengkel** (sekali bayar) | Stiker QR drum + pemasangan + onboarding bengkel |
| Paket **Basic** | **Rp70.000/bulan** | Maksimal **5 bengkel** |
| Paket **Pro** | **Rp150.000/bulan** | Sudah termasuk **18 bengkel** |
| Tambah bengkel (khusus Pro) | **+Rp10.000/bulan per bengkel** di atas 18 | Contoh: 25 bengkel = 150.000 + 7 × 10.000 = Rp220.000/bulan |
| Sensor IoT (opsional, bengkel besar) | Add-on, default **Rp75.000/bulan per sensor** | Khusus Pro |

| Fitur | Basic | Pro |
|---|---|---|
| QR drum + scan serah terima + bukti via WhatsApp | ✓ | ✓ |
| Lapor isi drum oleh bengkel + notifikasi drum penuh | ✓ | ✓ |
| Daftar siap jemput + rute sederhana (nearest-neighbor) | ✓ | ✓ |
| Optimasi rute (pilih bengkel, 2-opt, pecah trip sesuai kapasitas) | 🔒 | ✓ |
| Prediksi drum penuh + dashboard isi semua drum | 🔒 | ✓ |
| Riwayat & laporan serah terima, ekspor CSV, neraca liter | 🔒 | ✓ |
| Sensor IoT add-on | 🔒 | ✓ |

Fitur Pro tetap terlihat di Basic dengan gembok + tombol "Upgrade ke Pro". Basic tidak bisa menambah bengkel ke-6.

## Peran di aplikasi

| Peran | Yang dilihat/dilakukan | Bayar |
|---|---|---|
| **Pengepul** (pelanggan) | Kuota & tagihan, tambah bengkel, siap jemput, rute, scan QR → bukti serah terima, setor ke pengumpul, dashboard & neraca (Pro) | Basic / Pro + pemasangan |
| **Bengkel kecil** | Lapor isi via QR, minta jemput, info pengepul resmi & jadwal, bukti serah terima, QR drum | Gratis (pemasangan dibayar pengepul) |
| **Bengkel besar** | Semua fitur bengkel kecil + sensor otomatis, grafik 14 hari, prediksi, laporan limbah B3 triwulan | Gratis (sensor = add-on paket Pro pengepul) |
| **Pengumpul berizin** | Menerima setoran, neraca liter per pengepul & tanda potensi kebocoran, peta, riwayat | Gratis (pendukung) |
| **Produsen pelumas** | Dashboard agregat: % oli tertelusur, liter per kabupaten, tren bulanan | Gratis (mitra program) |

Peran dipilih di halaman pembuka (pengepul bisa langsung masuk sebagai Basic atau Pro) dan bisa diganti lewat pilihan peran di header. Saklar cepat Basic ⇄ Pro ada di ⚙ Pengaturan dan halaman **Paket & Tagihan**.

## Data demo (DIY)

- Pengepul demo (pelanggan): *UD Barokah Jaya Oli (Demo)*, pick-up 600 L. **Paket Basic: 5 bengkel aktif.** Saat pindah ke Pro tersedia **18 bengkel** (13 QR + 5 bersensor). Ada 4 **calon bengkel** untuk demo "Tambah bengkel".
- 2 pengepul lain (motor + jeriken 120 L, pick-up box 800 L) dengan 7 bengkel, supaya neraca liter di sisi pengumpul berizin terisi. *UD Mitra Oli Sleman (Demo)* sengaja menyetor ±25% lebih sedikit → "Potensi kebocoran".
- 1 pengumpul berizin: *PT Daur Oli Nusantara (Demo)*. Riwayat 3 bulan serah terima & setoran.
- Store versi 3 — data versi lama di localStorage otomatis di-reset ke seed baru.

## Stack

Vite + React 18 + TypeScript (strict) · Tailwind CSS v4 · React Router · Leaflet + OpenStreetMap · qrcode + html5-qrcode · Recharts · Zustand (persist ke localStorage, versi store 3) · vite-plugin-pwa · Vitest.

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
    pricing.ts        SEMUA harga & batas paket + calcMonthlyFee / calcInstallFee / canAddWorkshop
    lib.test.ts, v2.test.ts, pricing.test.ts
  data/
    seed.ts           data demo DIY (bengkel, pengepul, pengumpul, calon bengkel, riwayat 3 bulan)
    sensorSource.ts   interface SensorSource + SimulatedSensorSource
  store/            Zustand store (peran, pickup, setoran, notifikasi), data turunan
  components/       Layout + nav per peran, UI kit, peta, QR, grafik sensor
  pages/            Landing, AggregatorHome, Ledger, MapPage, RoutePage, CollectorHome, Handover,
                    Deposit, Receipt, WorkshopHome, WorkshopQr, B3Report, SponsorHome, History,
                    Pricing (Paket & Tagihan), AddWorkshop, Notifications, Settings, About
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

1. **(0:00) Basic penuh** — halaman pembuka → *Masuk (Paket Basic)*. Header menunjukkan **5 / 5 bengkel · Rp70.000/bln**. Tunjukkan fitur Pro yang terkunci (dashboard isi semua drum, neraca, Optimasi Rute, Riwayat).
2. **(0:30) Coba tambah bengkel** — *Tambah bengkel* → muncul "Paket Basic maksimal 5 bengkel" → **Upgrade ke Pro**. Header berubah jadi **18 / 18 bengkel**.
3. **(0:50) Bengkel ke-19** — pilih calon *Bengkel Rantai Prambanan* (isi cepat) → ringkasan biaya: **pemasangan Rp50.000 + tagihan bulanan naik Rp10.000** → konfirmasi → QR drum langsung jadi. Buka **Paket & Tagihan**: rincian tagihan, biaya pemasangan bulan ini, kuota "19 / 18 bengkel, +1 tambahan", dan kalkulator (geser 1–40 bengkel).
4. **(1:40) Optimasi rute** — tab **Rute** → *Pilih yang siap* → rute optimal vs urutan daftar, pecah trip sesuai kapasitas pick-up, **Buka di Google Maps**.
5. **(2:10) Serah terima & laporan** — **Scan QR** → bukti serah terima via WhatsApp → **Setor**. Lalu **Riwayat** (ekspor CSV) dan neraca liter di Beranda.
6. **(2:40) Pendukung** — ganti peran ke *Pengumpul berizin* untuk tanda **Potensi kebocoran**, atau *Bengkel besar* untuk laporan limbah B3 triwulan.

Catatan: pengepul demo punya 5 bengkel bersensor di paket Pro, jadi total bulanan = Rp150.000 + 5 × Rp75.000 (add-on sensor, opsional).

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
