import { useState, useEffect, useRef, useCallback } from 'react';
import { superAdminAPI } from '../services/api';
import Header from '../components/layout/Header';
import Card from '../components/ui/Card';
import Select from '../components/ui/Select';

const LANDING_URL = 'https://productivo.in/';
// Tall enough to render the entire landing page with NO inner iframe scrollbar,
// so the canvas overlay maps 1:1 to the page content (otherwise the heatmap
// drifts when the iframe scrolls internally). The whole block scrolls together
// in the dashboard. Adjust if the landing page grows taller.
const FRAME_H = 6000;

// Draw a click-density heatmap directly on a canvas (no heatmap.js — that
// library mutates read-only ImageData and breaks in modern browsers).
// Each point is a soft radial blob; overlapping blobs build intensity, then a
// blue→red color ramp is applied per pixel.
function drawHeatmap(canvas, points, radius = 70) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (!points.length) return;

  const maxVal = Math.max(2, ...points.map((p) => p.value));

  // 1) Paint greyscale alpha blobs — intensity accumulates where clicks overlap.
  for (const p of points) {
    const intensity = 0.25 + 0.75 * (p.value / maxVal);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    g.addColorStop(0, `rgba(0,0,0,${intensity})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2) Recolor by accumulated alpha (blue → cyan → green → yellow → red).
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data; // mutable copy — safe (unlike heatmap.js)
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 0) continue;
    const t = a / 255; // 0..1
    let r, gr, b;
    if (t < 0.25) { r = 0; gr = Math.round(t / 0.25 * 255); b = 255; }
    else if (t < 0.5) { r = 0; gr = 255; b = Math.round(255 - (t - 0.25) / 0.25 * 255); }
    else if (t < 0.75) { r = Math.round((t - 0.5) / 0.25 * 255); gr = 255; b = 0; }
    else { r = 255; gr = Math.round(255 - (t - 0.75) / 0.25 * 255); b = 0; }
    d[i] = r; d[i + 1] = gr; d[i + 2] = b;
    d[i + 3] = Math.min(200, a + 40); // a touch more opaque so sparse dots show
  }
  ctx.putImageData(img, 0, 0);
}

// Product-owner: first-party click heatmap over a live iframe of the landing page.
export default function Heatmap({ onMenuClick }) {
  const [device, setDevice] = useState('desktop');
  const [days, setDays] = useState('30');
  const [data, setData] = useState({ points: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  const load = useCallback(() => {
    setLoading(true);
    superAdminAPI.getHeatmap({ device, days, path: '/' })
      .then((r) => setData(r.data?.data || { points: [], total: 0 }))
      .catch(() => setData({ points: [], total: 0 }))
      .finally(() => setLoading(false));
  }, [device, days]);

  useEffect(() => { load(); }, [load]);

  // (Re)draw whenever data or size changes.
  useEffect(() => {
    const wrap = wrapRef.current, canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const render = () => {
      const w = wrap.clientWidth;
      if (!w) return;
      canvas.width = w;
      canvas.height = FRAME_H;
      const pts = (data.points || []).map((p) => ({
        x: Math.round((p.x / 100) * w),
        y: Math.round((p.y / 100) * FRAME_H),
        value: p.value,
      }));
      drawHeatmap(canvas, pts);
    };
    render();
    const t = setTimeout(render, 500);
    const ro = new ResizeObserver(render);
    ro.observe(wrap);
    return () => { clearTimeout(t); ro.disconnect(); };
  }, [data]);

  const frameWidth = device === 'mobile' ? 390 : device === 'tablet' ? 768 : '100%';

  return (
    <div>
      <Header title="Heatmap" subtitle="Where visitors click on the landing page" onMenuClick={onMenuClick} />

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <Select value={device} onChange={(e) => setDevice(e.target.value)}
          options={[
            { value: 'desktop', label: 'Desktop' },
            { value: 'mobile', label: 'Mobile' },
            { value: 'tablet', label: 'Tablet' },
          ]} />
        <Select value={days} onChange={(e) => setDays(e.target.value)}
          options={[
            { value: '7', label: 'Last 7 days' },
            { value: '30', label: 'Last 30 days' },
            { value: '90', label: 'Last 90 days' },
          ]} />
        <span className="ml-auto text-sm text-gray-500">{loading ? 'Loading…' : `${data.total} clicks`}</span>
      </div>

      <Card padding={false}>
        {data.total === 0 && !loading && (
          <div className="px-5 py-3 text-sm text-amber-600 dark:text-amber-400 border-b border-gray-100 dark:border-gray-800">
            No clicks captured yet for {device}. Data starts collecting once the updated landing page is live and visitors click.
          </div>
        )}
        <div ref={wrapRef} className="relative mx-auto" style={{ width: frameWidth, maxWidth: '100%' }}>
          <iframe
            title="Landing page"
            src={LANDING_URL}
            className="w-full block"
            style={{ height: `${FRAME_H}px`, border: 'none' }}
          />
          {/* Self-drawn heatmap canvas over the iframe */}
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full pointer-events-none"
            style={{ height: `${FRAME_H}px`, opacity: 0.7 }}
          />
        </div>
      </Card>

      <p className="text-xs text-gray-400 mt-3">
        Click coordinates are normalised to viewport width and bucketed by device. The overlay is directional — it shows where clicks cluster, not pixel-exact positions.
      </p>
    </div>
  );
}
