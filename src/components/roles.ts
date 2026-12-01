import {
  BarChart3,
  ClipboardList,
  Droplets,
  Factory,
  FileText,
  House,
  Info,
  Map,
  PackageCheck,
  QrCode,
  Radio,
  Route,
  Scale,
  ScanLine,
  Store,
  Tags,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '../lib/types';

export interface RoleMeta {
  label: string;
  desc: string;
  Icon: LucideIcon;
  /** Siapa yang bayar (ditampilkan di halaman pembuka). */
  price: string;
  tabs: { to: string; label: string; Icon: LucideIcon; end?: boolean }[];
}

export const ROLES: Record<Role, RoleMeta> = {
  aggregator: {
    label: 'Pengumpul berizin',
    desc: 'Terima setoran, neraca liter se-wilayah',
    Icon: Factory,
    price: 'Gratis (pendukung)',
    tabs: [
      { to: '/app', label: 'Beranda', Icon: House, end: true },
      { to: '/app/peta', label: 'Peta', Icon: Map },
      { to: '/app/neraca', label: 'Neraca', Icon: Scale },
      { to: '/app/rute', label: 'Rute', Icon: Route },
      { to: '/app/riwayat', label: 'Riwayat', Icon: FileText },
    ],
  },
  collector: {
    label: 'Pengepul lokal',
    desc: 'Pelanggan OILINK: kelola bengkel langganan, jemput, setor',
    Icon: Truck,
    price: 'Berlangganan Basic / Pro',
    tabs: [
      { to: '/app', label: 'Beranda', Icon: House, end: true },
      { to: '/app/rute', label: 'Rute', Icon: Route },
      { to: '/app/serah-terima', label: 'Scan QR', Icon: ScanLine },
      { to: '/app/setor', label: 'Setor', Icon: PackageCheck },
      { to: '/app/riwayat', label: 'Riwayat', Icon: FileText },
    ],
  },
  'workshop-qr': {
    label: 'Bengkel kecil',
    desc: 'Stiker QR: lapor isi drum, minta jemput',
    Icon: Store,
    price: 'Gratis (pemasangan dibayar pengepul)',
    tabs: [
      { to: '/app', label: 'Drum', Icon: Droplets, end: true },
      { to: '/app/riwayat', label: 'Riwayat', Icon: ClipboardList },
      { to: '/app/qr', label: 'QR Drum', Icon: QrCode },
      { to: '/app/tentang', label: 'Tentang', Icon: Info },
    ],
  },
  'workshop-iot': {
    label: 'Bengkel besar',
    desc: 'Sensor IoT otomatis + laporan limbah B3',
    Icon: Radio,
    price: 'Gratis (sensor opsional lewat paket Pro pengepul)',
    tabs: [
      { to: '/app', label: 'Drum', Icon: Droplets, end: true },
      { to: '/app/laporan', label: 'Laporan B3', Icon: FileText },
      { to: '/app/riwayat', label: 'Riwayat', Icon: ClipboardList },
      { to: '/app/qr', label: 'QR Drum', Icon: QrCode },
    ],
  },
  sponsor: {
    label: 'Produsen pelumas',
    desc: 'Dashboard agregat program anti oli palsu',
    Icon: BarChart3,
    price: 'Mitra program',
    tabs: [
      { to: '/app', label: 'Dashboard', Icon: BarChart3, end: true },
      { to: '/app/tagihan', label: 'Model Harga', Icon: Tags },
      { to: '/app/tentang', label: 'Tentang', Icon: Info },
    ],
  },
};

export const ROLE_ORDER: Role[] = ['collector', 'aggregator', 'workshop-qr', 'workshop-iot', 'sponsor'];
