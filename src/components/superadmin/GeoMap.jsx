import { useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { NEON } from '../grafana/grafanaTheme';

// Interactive visitor map: a dark Leaflet map with a circle per city, radius
// scaled by visit count. Only plots points that have real coordinates.
export default function GeoMap({ points = [], height = 420 }) {
  const located = useMemo(
    () => points.filter((p) => typeof p.lat === 'number' && typeof p.lon === 'number' && !(p.lat === 0 && p.lon === 0)),
    [points]
  );
  const maxV = Math.max(1, ...located.map((p) => p.visits || 0));
  // Centre on India by default (most traffic); fits the typical audience.
  const center = located.length ? [located[0].lat, located[0].lon] : [22.0, 79.0];

  return (
    <div style={{ height, borderRadius: 12, overflow: 'hidden', position: 'relative' }}>
      {located.length === 0 && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center text-sm text-slate-400 bg-[#0b1020]/80">
          No located visits yet (new visits capture coordinates going forward).
        </div>
      )}
      <MapContainer center={center} zoom={located.length ? 4 : 3} minZoom={2} scrollWheelZoom={false}
        style={{ height: '100%', width: '100%', background: '#0b1020' }} worldCopyJump>
        {/* Dark CARTO tiles to match the theme */}
        <TileLayer
          attribution='&copy; OpenStreetMap, &copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        {located.map((p, i) => {
          const r = 6 + 22 * Math.sqrt((p.visits || 0) / maxV);
          const color = p.paid > 0 ? NEON.green : p.signups > 0 ? NEON.violet : NEON.cyan;
          return (
            <CircleMarker key={i} center={[p.lat, p.lon]} radius={r}
              pathOptions={{ color, fillColor: color, fillOpacity: 0.35, weight: 1.5 }}>
              <Tooltip direction="top" offset={[0, -2]} opacity={1}>
                <div style={{ fontSize: 12 }}>
                  <strong>{p.location}</strong><br />
                  {p.visits} visits · {p.signups} signups · {p.paid} paid
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
