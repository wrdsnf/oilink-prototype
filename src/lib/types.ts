export type OilType = 'motor' | 'mobil' | 'campur';

/** Peran pengguna di demo. */
export type Role = 'aggregator' | 'collector' | 'workshop-qr' | 'workshop-iot' | 'sponsor';

/** Lapis pelacakan bengkel: QR saja (bengkel kecil) atau QR + sensor IoT (bengkel besar). */
export type Tier = 'qr' | 'iot';

export type Kabupaten = 'Sleman' | 'Bantul' | 'Kota Yogyakarta';

export interface LatLng {
  lat: number;
  lng: number;
}

/** Geometri drum + posisi sensor. Sensor dipasang di tutup, menghadap ke bawah. */
export interface DrumSpec {
  capacityL: number;
  /** Tinggi kolom oli maksimum (cm) saat drum penuh. */
  heightCm: number;
  /** Jarak sensor ke permukaan oli saat drum penuh (zona mati sensor), cm. */
  sensorOffsetCm: number;
}

/** Laporan isi drum manual dari bengkel (scan QR → pilih ¼ / ½ / ¾ / penuh). */
export interface DrumReport {
  t: number;
  liters: number;
  /** 'pickup' = baseline setelah dikosongkan saat serah terima. */
  source: 'report' | 'pickup';
}

export interface Workshop {
  id: string;
  name: string;
  address: string;
  kabupaten: Kabupaten;
  lat: number;
  lng: number;
  phone: string;
  tier: Tier;
  drum: DrumSpec;
  oilType: OilType;
  /** Kode drum (tercetak di stiker QR). */
  drumCode: string;
  /** Status sensor (hanya bengkel IoT). */
  online: boolean;
  /** Rata-rata oli masuk per hari (L). */
  dailyL: number;
  /** Ambang khusus dalam persen. null = default 80%. */
  thresholdPct: number | null;
  /** Pengepul mitra yang bertugas di bengkel ini. */
  collectorId: string;
  /** Laporan manual terakhir (bengkel QR). */
  lastReport: DrumReport;
  /** Waktu bengkel menekan "Minta jemput" (null = tidak ada permintaan aktif). */
  pickupRequestedAt: number | null;
  /** Aktif dalam langganan OILINK (bengkel pengepul demo bisa nonaktif saat paket Basic). */
  enrolled: boolean;
  /** Termasuk 5 bengkel paket Basic pengepul demo. */
  basicSet: boolean;
  /** Waktu ditambahkan lewat "Tambah bengkel" (null = data awal). */
  addedAt: number | null;
}

/** Catatan biaya pemasangan bengkel baru (sekali bayar). */
export interface Install {
  workshopId: string;
  at: number;
  fee: number;
}

/** Pengepul oli bekas — pelanggan OILINK yang membayar (pengepul demo) atau pengepul lain. */
export interface Collector extends LatLng {
  id: string;
  name: string;
  owner: string;
  phone: string;
  vehicle: string;
  capacityL: number;
  baseLabel: string;
}

/** Pengumpul/pengolah berizin (pengguna pendukung, gratis: menerima setoran & melihat neraca). */
export interface Aggregator extends LatLng {
  name: string;
  license: string;
  baseLabel: string;
}

export interface SensorState {
  distanceCm: number;
  liters: number;
  updatedAt: number;
}

export interface HistoryPoint {
  t: number;
  l: number;
}

/** Serah terima tahap 1: bengkel → pengepul. */
export interface Pickup {
  id: string;
  createdAt: number;
  workshopId: string;
  workshopName: string;
  collectorId: string;
  volumeL: number;
  oilType: OilType;
  note: string;
  /** Diisi saat pickup ini disetorkan ke pengumpul berizin. */
  depositId: string | null;
}

/** Serah terima tahap 2: pengepul → pengumpul berizin (satu dokumen untuk beberapa pickup). */
export interface Deposit {
  id: string;
  createdAt: number;
  collectorId: string;
  pickupIds: string[];
  /** Total liter menurut dokumen pickup (dideklarasikan). */
  declaredL: number;
  /** Liter yang benar-benar diterima & diukur di gudang pengumpul. */
  receivedL: number;
  note: string;
}

export type NotifKind = 'full' | 'request' | 'leak' | 'b3' | 'offline';

export interface AppNotification {
  id: string;
  createdAt: number;
  kind: NotifKind;
  message: string;
  /** Tautan di dalam app. */
  href: string;
  audience: Role[];
  read: boolean;
}

export interface Schedule {
  createdAt: number;
  collectorId: string;
  trips: string[][];
}
