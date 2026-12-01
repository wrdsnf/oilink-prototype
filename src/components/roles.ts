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
    desc: 'Dashboard pasokan se-wilayah, neraca liter, rute',
    Icon: Factory,
    price: 'Dashboard Rp1 jt/bulan',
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
    desc: 'App lapangan: jemput, scan QR, setor',
    Icon: Truck,
    price: 'Gratis',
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
    price: 'QR Rp15–20 rb/bulan',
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
    price: 'Sensor Rp75 rb + laporan B3 Rp75 rb/bulan',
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
    price: 'Sponsor ±Rp10 rb per bengkel/bulan',
    tabs: [
      { to: '/app', label: 'Dashboard', Icon: BarChart3, end: true },
      { to: '/app/harga', label: 'Paket & Harga', Icon: Tags },
      { to: '/app/tentang', label: 'Tentang', Icon: Info },
    ],
  },
};

export const ROLE_ORDER: Role[] = ['aggregator', 'collector', 'workshop-qr', 'workshop-iot', 'sponsor'];
