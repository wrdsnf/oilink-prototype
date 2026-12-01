# Prompt untuk Claude Code — Update Prototype OILINK ke Konsep Baru (v2)

> Jalankan Claude Code di folder proyek `proto` yang sudah ada, lalu salin semua isi di bawah garis ini.

---

## Peran & tujuan

Kamu adalah engineer full-stack. Di folder ini sudah ada **prototype web app OILINK** (Vite + React + TS + Tailwind v4 + Zustand + Leaflet + Vitest). Prototype lama dibuat untuk konsep lama: *menyewakan sensor IoT ke pengepul, dengan paket Basic/Pro*. Konsepnya sekarang **berubah**. Tugasmu adalah **memperbarui prototype ini** ke konsep baru di bawah, untuk demo lomba bisnis INTION 3.0.

Aturan kerja:
- **Refactor, jangan mulai dari nol.** Pakai ulang logika yang sudah ada di `src/lib/` (volume, prediksi, rute, CSV), komponen UI, peta, QR, dan simulator.
- Mulai dengan membaca kode yang ada. Lalu tulis rencana singkat: apa yang dipertahankan, diubah, dan dihapus, plus model data baru. Setelah itu kerjakan sesuai "Urutan pengerjaan".
- Setelah tiap tahap, jalankan `npm run build` dan `npm test`, lalu perbaiki sampai bersih.
- Semua data tetap **simulasi di browser**: tanpa backend, login, atau pembayaran sungguhan.

## Konsep baru OILINK (ringkas)

**OILINK adalah sistem pelacakan oli bekas dua lapis yang mencatat setiap liter dari bengkel sampai ke pengolah resmi**, supaya oli bekas tidak bocor jadi bahan oli palsu atau mencemari lingkungan.

Masalah yang diselesaikan:
- Bengkel tidak tahu siapa pengepulnya. Penjemputan terjadi sekitar 2 bulan sekali, tanpa catatan.
- Hanya sekitar 10% oli bekas yang sampai ke pengolah resmi.
- Sistem pemerintah (Festronik/Silacak) baru mencatat dari truk, jadi rantai **bengkel → truk** tidak tercatat.

### Dua lapis pelacakan
1. **Lapis QR (semua bengkel, terutama bengkel kecil):** setiap drum punya stiker QR. Bengkel bisa **lapor isi drum** dengan cepat lewat QR (pilih ¼ / ½ / ¾ / penuh). Saat menjemput, pengepul **scan QR**, dan tercatatlah serah terima (waktu, liter, siapa).
2. **Lapis IoT (hanya bengkel besar, ±600 L/bulan):** drum dipasangi sensor ultrasonik + ESP32 yang mengukur isi drum secara otomatis. Simulator sensor dan konversi `distance_cm → liter` yang sudah ada dipakai di sini.

### Rantai yang dilacak
`Bengkel → Pengepul lokal → Pengumpul/pengolah berizin`

Setiap perpindahan dicatat sebagai **serah terima** (Digital Waste Passport). Fitur kunci baru adalah **neraca liter (mass balance)**: liter yang diambil pengepul dari bengkel dibandingkan dengan liter yang ia setor ke pengumpul berizin. Jika ada selisih besar, muncul tanda **"Potensi kebocoran"**. Inilah yang membuat oli bekas sulit diselewengkan menjadi oli palsu.

### Peran pengguna & siapa yang bayar

| Peran | Yang dilihat/dilakukan | Bayar? |
|---|---|---|
| **Pengumpul berizin** (pengguna utama, mis. pengolah resmi; pakai nama fiktif) | Dashboard pasokan se-wilayah, isi drum semua bengkel, pengepul mitra, neraca liter, rute | Ya: **Dashboard Rp1 jt/bulan** |
| **Pengepul lokal** (mitra) | App lapangan: daftar bengkel siap jemput, rute, scan QR, setor ke pengumpul berizin | **Gratis** |
| **Bengkel kecil** | QR drum, lapor isi, bukti serah terima | **QR Rp15–20 rb/bulan** |
| **Bengkel besar / resmi** | Sensor IoT, isi drum otomatis, **laporan limbah B3 otomatis** | **Sensor Rp75 rb/bulan + aktivasi**, **laporan B3 Rp75 rb/bulan** |
| **Produsen pelumas** (sponsor program anti oli palsu) | Dashboard agregat: % oli bekas tertelusur, liter per wilayah, tren | Sponsor, misalnya Rp10 rb per bengkel/bulan |

Harga cukup ditampilkan di halaman **"Paket & Harga"**. Jangan tampilkan proyeksi keuangan, NPV, atau payback di app.

Tambahkan juga **mode uji coba**: badge "Uji coba gratis — sisa X hari" di akun pengumpul berizin. Ini menunjukkan strategi trial gratis 2–3 bulan.

## Yang dihapus / diganti dari versi lama

- Paket **Basic/Pro** dan saklar Basic ⇄ Pro → **dihapus**. Diganti dengan **pemilihan peran** di halaman pembuka dan saklar peran cepat di header.
- Gembok "Upgrade ke Pro" → dihapus. Akses fitur ditentukan oleh peran, bukan paket.
- Tagline lama "Sewa sensor IoT untuk pengepul" → diganti dengan "Lacak oli bekas dari bengkel sampai pengolah resmi".
- Lokasi seed **Magelang** → diganti **DIY (Yogyakarta)**, sekitar lat -7.80, lng 110.37 (Sleman, Bantul, Kota Yogyakarta).

## Data demo (seed) baru

Semua nama harus **fiktif**. Jangan pakai nama perusahaan atau bengkel sungguhan.

- **1 pengumpul berizin:** "PT Daur Oli Nusantara (Demo)", gudang di kawasan industri fiktif, status "Uji coba gratis, sisa 47 hari".
- **3 pengepul lokal mitra**, masing-masing dengan kendaraan (pick-up 600 L, motor + jeriken 120 L, dll.).
- **±18 bengkel** di DIY:
  - ±13 **bengkel kecil (QR saja)**. Isi drum berasal dari laporan manual terakhir plus estimasi laju (±175 L/bulan). Tampilkan label "estimasi" dan waktu lapor terakhir.
  - ±5 **bengkel besar (QR + sensor)**, laju ±600–800 L/bulan, punya riwayat sensor 14 hari. Satu sensor offline.
- **Riwayat serah terima 3 bulan:**
  - bengkel → pengepul
  - pengepul → pengumpul berizin
  - **Satu pengepul sengaja dibuat punya selisih ±25%** (setor jauh lebih sedikit daripada yang diambil), supaya fitur "Potensi kebocoran" terlihat saat demo.

## Halaman & fitur

Semua teks UI dalam **Bahasa Indonesia**. Desain mobile-first (390 px) yang tetap rapi di desktop. Pertahankan bottom nav, tapi isinya menyesuaikan peran.

### 0. Halaman pembuka
- Logo, tagline baru, dan satu kalimat masalah ("Hanya ±10% oli bekas sampai ke pengolah resmi").
- Tombol masuk sebagai: **Pengumpul berizin**, **Pengepul lokal**, **Bengkel kecil**, **Bengkel besar**, **Produsen pelumas**.
- Banner kecil: "Prototype — data disimulasikan".

### 1. Pengumpul berizin (dashboard utama)
- **Ringkasan:**
  - total liter tertelusur bulan ini
  - liter siap jemput se-wilayah
  - bengkel aktif (QR vs sensor)
  - pengepul mitra
  - jumlah tanda kebocoran
- **Peta:** semua bengkel.
  - Ikon dibedakan: QR = ikon stiker, sensor = ikon sinyal.
  - Warna sesuai isi drum. Status juga ditandai dengan ikon/label, bukan warna saja.
- **Neraca liter per pengepul:** tabel "diambil dari bengkel vs disetor ke kita", lalu selisih %. Jika selisih > 10%, beri badge merah "Potensi kebocoran". Klik → detail transaksi.
- **Optimasi rute:** pakai `route.ts` yang sudah ada (nearest-neighbor + 2-opt + pemecahan trip sesuai kapasitas kendaraan). Bisa ditugaskan ke pengepul mitra.
- **Prediksi penuh** untuk bengkel bersensor: pakai `prediction.ts`.
- **Riwayat serah terima + ekspor CSV.**

### 2. Pengepul lokal (app lapangan, gratis)
- Daftar bengkel siap jemput, urut dari yang paling penuh atau dari rute.
- Rute hari ini, plus tombol "Buka di Google Maps".
- **Scan QR** drum → form volume → simpan. Setelah itu isi drum direset dan bukti serah terima dibuat (QR + kirim via WhatsApp).
- **Setor ke pengumpul berizin:** pilih beberapa serah terima → buat satu dokumen setoran (ini yang dipakai untuk neraca liter).
- Badge "Mitra terverifikasi" sebagai nilai buat pengepul: legal dan dapat pasokan.

### 3. Bengkel kecil (lapis QR)
- **Lapor isi drum:** tombol besar ¼ / ½ / ¾ / Penuh (simulasikan seolah-olah datang dari scan QR di drum).
- Saat drum penuh, muncul tombol "Minta jemput", yang memberi notifikasi ke pengepul/pengumpul.
- Info siapa pengepul resmi untuk bengkel ini dan kapan jadwal jemput berikutnya. Ini menjawab masalah "bengkel tidak tahu siapa pengepulnya".
- Riwayat serah terima + **bukti serah terima resmi** yang bisa diunduh.
- QR drum yang bisa dicetak.

### 4. Bengkel besar (lapis IoT)
- Semua fitur bengkel kecil, ditambah isi drum otomatis dari sensor: ilustrasi drum, nilai `distance_cm` mentah → liter, grafik 14 hari.
- **Laporan limbah B3 otomatis:**
  - Ringkasan per **triwulan** (bengkel penghasil limbah B3 wajib lapor minimal tiap 3 bulan).
  - Isinya total liter, daftar serah terima, nama pengepul & pengumpul penerima.
  - Tombol "Unduh laporan" (CSV + halaman siap-cetak / print to PDF).
  - Pengingat "Batas lapor triwulan: X hari lagi".

### 5. Produsen pelumas (sponsor)
- Dashboard agregat tanpa data pribadi bengkel:
  - % oli bekas tertelusur sampai pengolah resmi
  - liter per kabupaten (grafik batang)
  - tren bulanan
  - jumlah bengkel dalam program
- Kartu "Program anti oli palsu disponsori oleh [Pelumas Fiktif]".

### 6. Notifikasi
Pertahankan sistem yang ada (in-app + browser Notification). Jenis notifikasi baru:
- drum penuh / minta jemput
- potensi kebocoran
- batas laporan B3
- sensor offline

### 7. Paket & Harga
Tabel harga per peran sesuai tabel di atas, plus catatan "Pengepul lokal gratis" dan "Uji coba gratis 2–3 bulan untuk pengumpul berizin".

### 8. Pengaturan & Tentang
- **Pengaturan:**
  - saklar peran
  - kontrol simulator (pertahankan: jeda/jalan, kecepatan, "isi drum X sekarang")
  - tombol "Simulasikan kebocoran" (agar juri bisa memicu)
  - "Reset data demo"
- **Halaman "Tentang":**
  - diagram sederhana rantai bengkel → pengepul → pengumpul berizin
  - penjelasan dua lapis QR + IoT
  - posisi dibanding kompetitor: Festronik/Silacak berhenti di truk, pengepul manual tanpa jejak, OILINK mulai dari bengkel

## Desain

- Warna selaras dengan BMC: **navy #0B2A66** (utama), **kuning #F5B700** (aksen/peringatan), **teal #1FA3A0** (status positif), latar #F4F8FC.
- Font Inter (isi) dan Poppins (judul). Kontras teks minimal 4.5:1, tombol minimal 44 px, ikon `lucide-react` (tanpa emoji).

## Kualitas

- TypeScript strict, tanpa `any` yang tidak perlu.
- Logika murni baru masuk ke `src/lib/` dan wajib diberi unit test Vitest:
  - `ledger.ts`: hitung neraca liter per pengepul dan tandai selisih di atas ambang.
  - `estimate.ts`: estimasi isi drum bengkel QR dari laporan terakhir + laju.
  - `b3report.ts`: agregasi serah terima per triwulan.
- Test lama yang masih relevan (volume, prediksi, rute) tetap harus lulus.
- **Migrasi localStorage:** naikkan versi store Zustand supaya data lama (Magelang/Basic-Pro) tidak bentrok. Kalau versinya beda, reset ke seed baru.

## Urutan pengerjaan

1. Baca kode yang ada, tulis rencana refactor + model data baru (peran, bengkel QR/sensor, pengepul, pengumpul, serah terima 2 tahap, setoran).
2. Hapus Basic/Pro, buat sistem peran + halaman pembuka baru + saklar peran.
3. Seed DIY baru + migrasi store + `estimate.ts` + `ledger.ts` (dengan test).
4. Dashboard pengumpul berizin (ringkasan, peta, neraca liter, rute, riwayat).
5. App pengepul lokal (scan QR, serah terima, setoran ke pengumpul).
6. Tampilan bengkel kecil & bengkel besar + `b3report.ts` (dengan test) + laporan siap-cetak.
7. Dashboard produsen pelumas, Paket & Harga, notifikasi baru, Pengaturan, Tentang.
8. Polishing UI, perbarui **README** (konsep baru, skenario demo 3 menit per peran, rencana integrasi ESP32 yang lama tetap dipertahankan), lalu `npm run build` + `npm test` sampai bersih. Pastikan `vercel.json` tetap ada untuk deploy.

## Skenario demo 3 menit (tulis juga di README)

1. **Bengkel kecil:** lapor drum "Penuh" lewat QR → minta jemput.
2. **Pengepul lokal:** lihat notifikasi → rute → scan QR → bukti serah terima terkirim ke bengkel.
3. **Pengepul lokal:** setor ke pengumpul berizin.
4. **Pengumpul berizin:** lihat liter tertelusur naik, lalu tunjukkan pengepul dengan badge "Potensi kebocoran".
5. **Bengkel besar:** tunjukkan sensor otomatis + unduh laporan limbah B3 triwulan.
6. **Produsen pelumas:** tunjukkan % oli tertelusur per wilayah.

## Yang TIDAK perlu

- Login, pembayaran, backend, hardware sungguhan, atau proyeksi keuangan.
- Nama bengkel, pengepul, pengumpul, atau merek pelumas sungguhan (termasuk nama pengolah resmi yang asli).
