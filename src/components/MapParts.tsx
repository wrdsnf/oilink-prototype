import L from 'leaflet';
import { useEffect, type ReactNode } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet';
import type { LatLng, Tier } from '../lib/types';
import { STATUS_META, type FillStatus } from './ui';

const GLYPH: Record<FillStatus, string> = { full: '!', mid: '', low: '', offline: '×' };

// ikon kecil inline (bukan emoji): stiker QR & sinyal sensor
const QR_SVG = (c: string) =>
  `<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="0.5" y="0.5" width="4.5" height="4.5" fill="none" stroke="${c}" stroke-width="1.3"/><rect x="7" y="0.5" width="4.5" height="4.5" fill="none" stroke="${c}" stroke-width="1.3"/><rect x="0.5" y="7" width="4.5" height="4.5" fill="none" stroke="${c}" stroke-width="1.3"/><rect x="7.5" y="7.5" width="1.8" height="1.8" fill="${c}"/><rect x="9.8" y="9.8" width="1.8" height="1.8" fill="${c}"/></svg>`;
const SIGNAL_SVG = (c: string) =>
  `<svg width="13" height="12" viewBox="0 0 13 12" aria-hidden="true"><circle cx="6.5" cy="7" r="1.4" fill="${c}"/><path d="M3.8 9.6a3.8 3.8 0 0 1 0-5.2M9.2 4.4a3.8 3.8 0 0 1 0 5.2M1.6 11.4a6.8 6.8 0 0 1 0-8.8M11.4 2.6a6.8 6.8 0 0 1 0 8.8" fill="none" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/></svg>`;

export function statusIcon(status: FillStatus, label: string, tier: Tier, selected = false): L.DivIcon {
  const m = STATUS_META[status];
  const ring = selected ? 'box-shadow:0 0 0 4px rgba(11,42,102,.45);' : 'box-shadow:0 1px 4px rgba(0,0,0,.35);';
  const shape = status === 'full' ? 'border-radius:6px;' : status === 'offline' ? 'border-radius:4px;border-style:dashed;' : 'border-radius:999px;';
  const tierIcon = tier === 'iot' ? SIGNAL_SVG(m.text) : QR_SVG(m.text);
  return L.divIcon({
    className: 'oil-marker',
    iconSize: [66, 26],
    iconAnchor: [33, 13],
    html: `<div style="display:flex;align-items:center;justify-content:center;gap:3px;height:26px;min-width:56px;padding:0 6px;background:${m.hex};color:${m.text};border:2px solid #fff;${shape}${ring}font:700 12px Inter,sans-serif;white-space:nowrap">${tierIcon}${GLYPH[status] ? `<span aria-hidden="true">${GLYPH[status]}</span>` : ''}${label}</div>`,
  });
}

export function numberIcon(n: number | string, color: string): L.DivIcon {
  return L.divIcon({
    className: 'oil-marker',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:999px;background:${color};color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);font:800 12px Inter,sans-serif">${n}</div>`,
  });
}

export function baseIcon(label: string, color = '#0B2A66'): L.DivIcon {
  return L.divIcon({
    className: 'oil-marker',
    iconSize: [40, 30],
    iconAnchor: [20, 15],
    html: `<div style="display:flex;align-items:center;justify-content:center;min-width:40px;height:30px;padding:0 4px;border-radius:8px;background:${color};color:#fff;border:2px solid #F5B700;box-shadow:0 1px 4px rgba(0,0,0,.4);font:800 10px Inter,sans-serif">${label}</div>`,
  });
}

function FitBounds({ points }: { points: LatLng[] }) {
  const map = useMap();
  const key = points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|');
  useEffect(() => {
    if (points.length === 0) return;
    map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [36, 36], maxZoom: 14 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

export interface MapBase extends LatLng {
  label: string;
  title: string;
  color?: string;
}

export function BaseMap({ children, fit, bases = [], className = 'h-[60vh]' }: { children?: ReactNode; fit: LatLng[]; bases?: MapBase[]; className?: string }) {
  const center = fit[0] ?? bases[0] ?? { lat: -7.8, lng: 110.37 };
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={12} className={`z-0 w-full rounded-2xl ${className}`} scrollWheelZoom>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {bases.map((b) => (
        <Marker key={`${b.label}-${b.lat}`} position={[b.lat, b.lng]} icon={baseIcon(b.label, b.color)}>
          <Tooltip>{b.title}</Tooltip>
        </Marker>
      ))}
      <FitBounds points={[...bases, ...fit]} />
      {children}
    </MapContainer>
  );
}
