# Prompt untuk Claude Code — Update Model Harga OILINK (v3)

> Jalankan Claude Code di folder `proto`, lalu salin semua isi di bawah garis ini.

---

## Tugas

Di folder ini ada prototype web app OILINK (Vite + React + TS + Tailwind + Zustand + Vitest). **Model harganya berubah.** Perbarui app supaya sesuai model harga baru di bawah, tanpa merusak fitur lain.

Aturan kerja:
- Mulai dengan membaca kode yang ada dan cek kondisinya. Prototype ini mungkin masih versi lama (paket Basic/Pro, seed Magelang) atau sudah versi peran (pengumpul berizin, pengepul lokal, bengkel kecil/besar, produsen pelumas, seed DIY).
- Tulis rencana singkat: apa yang diubah dan apa yang dipertahankan. Lalu kerjakan sesuai urutan di bawah.
- **Refactor, jangan mulai dari nol.** Logika rute, prediksi, volume sensor, QR, serah terima, neraca liter, dan laporan B3 yang sudah ada tetap dipakai.
- Setelah tiap tahap, jalankan `npm run build` dan `npm test`, lalu perbaiki sampai bersih.
- Tetap tanpa backend, login, atau pembayaran sungguhan. Semua simulasi di browser.

## Model harga baru

**Pelanggan yang membayar adalah pengepul oli bekas.** Pengepul berlangganan OILINK untuk mengelola bengkel-bengkel langganannya.

| Komponen | Harga | Keterangan |
|---|---|---|
| **Biaya pemasangan** | **Rp50.000 per bengkel** (sekali bayar) | Stiker QR drum + pemasangan + onboarding bengkel |
| **Paket Basic** | **Rp70.000/bulan** | Maksimal **5 bengkel** |
| **Paket Pro** | **Rp150.000/bulan** | Sudah termasuk **18 bengkel** |
| **Tambah bengkel (khusus Pro)** | **+Rp10.000/bulan per bengkel** di atas 18 | Contoh: 25 bengkel = 150.000 + 7 × 10.000 = Rp220.000/bulan |
| **Sensor IoT (opsional, bengkel besar)** | Add-on, harga diatur di config (default Rp75.000/bulan per sensor) | Tandai di UI sebagai "opsional" |

Aturan:
- Basic **tidak bisa** menambah bengkel ke-6. Saat mencoba, muncul ajakan "Upgrade ke Pro".
- **Semua angka harga dan batas wajib ada di satu file config** (mis. `src/lib/pricing.ts`), supaya tim bisa mengubah harga tanpa mengubah UI.

### Fitur per paket

| Fitur | Basic | Pro |
|---|---|---|
| QR drum + scan serah terima + bukti serah terima via WhatsApp | ✓ | ✓ |
| Lapor isi drum oleh bengkel + notifikasi drum penuh | ✓ | ✓ |
| Daftar siap jemput + rute sederhana (nearest-neighbor) | ✓ | ✓ |
| Optimasi rute (pilih bengkel, 2-opt, pecah trip sesuai kapasitas kendaraan) | 🔒 | ✓ |
| Prediksi drum penuh + dashboard isi semua drum | 🔒 | ✓ |
| Riwayat & laporan serah terima, ekspor CSV, neraca liter | 🔒 | ✓ |
| Sensor IoT add-on | 🔒 | ✓ |

Fitur Pro yang terkunci tetap **terlihat** di Basic, dengan gembok + tombol "Upgrade ke Pro". Ini penting untuk demo model bisnis.

### Peran lain
Jika versi peran sudah ada, peran lain tetap dipertahankan sebagai pengguna **gratis / pendukung**:
- **Bengkel:** gratis, karena biaya pemasangan dibayar pengepul. Lihat QR drum, lapor isi, bukti serah terima, laporan B3 untuk bengkel besar.
- **Pengumpul berizin:** menerima setoran dari pengepul dan melihat neraca liter.
- **Produsen pelumas:** dashboard agregat.

Jika versinya masih yang lama, cukup sediakan mode **Pengepul (Basic)**, **Pengepul (Pro)**, dan **Bengkel**.

## Yang harus dibuat / diubah

1. **`src/lib/pricing.ts`** berisi:
   - konstanta harga
   - `PLANS` (basic/pro: harga, batas bengkel, fitur)
   - fungsi murni `calcMonthlyFee(plan, jumlahBengkel, jumlahSensor)`, `calcInstallFee(jumlahBengkelBaru)`, `canAddWorkshop(plan, jumlahSekarang)`
   - unit test Vitest, minimal untuk kasus: Basic 5 bengkel, Basic menolak bengkel ke-6, Pro 18 bengkel = 150.000, Pro 25 bengkel = 220.000, pemasangan 3 bengkel = 150.000.
2. **Store:**
   - state baru: `plan` (basic/pro), daftar bengkel milik pengepul, jumlah sensor aktif, tanggal mulai langganan
   - **naikkan versi persist** supaya data lama di localStorage tidak bentrok; kalau versi beda, reset ke seed
   - seed: pengepul demo punya **5 bengkel di Basic**, dan saat pindah ke Pro tersedia **18 bengkel**; sisakan beberapa bengkel "calon" untuk demo tambah bengkel
3. **Halaman "Paket & Tagihan"** (baru atau ganti halaman harga yang ada):
   - kartu Basic vs Pro (harga, batas bengkel, daftar fitur), tombol pindah paket
   - **rincian tagihan bulan ini**: biaya paket + tambahan bengkel + sensor = total
   - **biaya pemasangan** bengkel baru bulan ini
   - indikator kuota, mis. "5 / 5 bengkel (Basic)" atau "21 / 18 bengkel, +3 tambahan (Pro)"
   - **kalkulator simulasi**: geser jumlah bengkel 1–40 → tampil paket yang disarankan + total biaya/bulan + biaya per bengkel
4. **Alur "Tambah bengkel":**
   - Form (nama fiktif, alamat, titik di peta, kapasitas drum, opsi sensor).
   - Ringkasan biaya sebelum konfirmasi: "Pemasangan Rp50.000 + tagihan bulanan naik Rp10.000" (Pro, di atas 18). Di Basic saat penuh, tampilkan ajakan upgrade.
   - Setelah konfirmasi, bengkel baru langsung punya QR drum.
5. **Header/Beranda:** badge paket aktif + kuota bengkel. Saklar cepat Basic ⇄ Pro untuk juri tetap ada di Pengaturan atau header.
6. **Bersihkan sisa harga lama:** hapus semua tampilan harga lama (QR Rp15–20 rb/bengkel, dashboard Rp1 jt, laporan B3 Rp75 rb, sponsor per bengkel, sewa sensor lama) yang bertentangan dengan model baru. Cari di seluruh `src/` dan README.
7. **README:** perbarui bagian model bisnis dengan tabel harga baru, lalu skenario demo 3 menit:
   - Basic penuh di 5 bengkel → coba tambah → upgrade Pro
   - tambah bengkel ke-19 → tagihan naik Rp10.000 + pemasangan Rp50.000
   - tunjukkan optimasi rute dan laporan

## Urutan pengerjaan

1. Baca kode, tulis rencana.
2. `pricing.ts` + test.
3. Store + migrasi + seed.
4. Halaman Paket & Tagihan + kalkulator.
5. Alur tambah bengkel + pembatasan Basic.
6. Gembok fitur Pro + badge kuota.
7. Bersihkan harga lama, README.
8. `npm run build` + `npm test` sampai bersih.

## Desain

Ikuti gaya yang sudah ada: navy #0B2A66, kuning #F5B700, teal #1FA3A0, Inter/Poppins, ikon lucide-react, tombol minimal 44 px. Format rupiah dengan `Intl.NumberFormat('id-ID')`.

## Yang TIDAK perlu

Pembayaran sungguhan, invoice PDF, login, backend, proyeksi keuangan, atau nama bengkel/perusahaan sungguhan.
