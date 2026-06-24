import { useState, useEffect, useRef, useCallback } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { superAdminAPI } from '../../services/api';
import { NEON, grafanaTooltip } from '../grafana/grafanaTheme';
import Select from '../ui/Select';

const LANDING_URL = 'https://productivo.in/';
// Iframe/overlay height. Kept modest so the panel shows the page at a sensible
// size — top-of-page clicks (nav, hero CTAs, where most clicks land) align well.
const FRAME_H = 1400;
const DONUT = [NEON.blue, NEON.green, NEON.amber, NEON.cyan, NEON.red, NEON.violet];

// Self-drawn canvas heatmap (no heatmap.js — it breaks on modern ImageData).
function drawHeatmap(canvas, points, radius = 70) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (!points.length) return;
  const maxVal = Math.max(2, ...points.map((p) => p.value));
  for (const p of points) {
    const intensity = 0.3 + 0.7 * (p.value / maxVal);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    g.addColorStop(0, `rgba(0,0,0,${intensity})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 0) continue;
    const t = a / 255;
    let r, gr, b;
    // blue → cyan → green → yellow → red ramp
    if (t < 0.25) { r = 0; gr = Math.round(t / 0.25 * 255); b = 255; }
    else if (t < 0.5) { r = 0; gr = 255; b = Math.round(255 - (t - 0.25) / 0.25 * 255); }
    else if (t < 0.75) { r = Math.round((t - 0.5) / 0.25 * 255); gr = 255; b = 0; }
    else { r = 255; gr = Math.round(255 - (t - 0.75) / 0.25 * 255); b = 0; }
    d[i] = r; d[i + 1] = gr; d[i + 2] = b;
    // High, near-uniform opacity so the colours are clearly visible over the
    // dark landing page (the old alpha-scaled version was barely visible).
    d[i + 3] = 235;
  }
  ctx.putImageData(img, 0, 0);
}

export default function HeatmapTab() {
  const [device, setDevice] = useState('desktop');
  const [days, setDays] = useState('30');
  const [data, setData] = useState({ points: [], total: 0, byLabel: [], byDevice: [] });
  const [loading, setLoading] = useState(true);
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  const load = useCallback(() => {
    setLoading(true);
    superAdminAPI.getHeatmap({ device, days, path: '/' })
      .then((r) => setData(r.data?.data || { points: [], total: 0, byLabel: [], byDevice: [] }))
      .catch(() => setData({ points: [], total: 0, byLabel: [], byDevice: [] }))
      .finally(() => setLoading(false));
  }, [device, days]);

  useEffect(() => { load(); }, [load]);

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
  const labelData = (data.byLabel || []).map((l) => ({ name: l.label, value: l.value }));

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={device} onChange={(e) => setDevice(e.target.value)}
          options={[{ value: 'desktop', label: 'Desktop' }, { value: 'mobile', label: 'Mobile' }, { value: 'tablet', label: 'Tablet' }]} />
        <Select value={days} onChange={(e) => setDays(e.target.value)}
          options={[{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }]} />
        <span className="ml-auto text-sm text-slate-400">{loading ? 'Loading…' : `${data.total} clicks`}</span>
      </div>

      {/* Data panels: top-clicked elements + device donut */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <div className="text-sm font-semibold text-slate-200 mb-3">Most-clicked elements</div>
          {labelData.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No labelled clicks yet.</p>
          ) : (
            <div style={{ width: '100%', height: Math.max(160, labelData.length * 28) }}>
              <ResponsiveContainer>
                <BarChart data={labelData} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11, fill: '#cbd5e1' }} />
                  <Tooltip {...grafanaTooltip} />
                  <Bar dataKey="value" fill={NEON.blue} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <div className="text-sm font-semibold text-slate-200 mb-2">Clicks by device</div>
          {(!data.byDevice || data.byDevice.length === 0) ? (
            <p className="text-sm text-slate-500 py-12 text-center">No data.</p>
          ) : (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.byDevice} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={2}>
                    {data.byDevice.map((_, i) => <Cell key={i} fill={DONUT[i % DONUT.length]} />)}
                  </Pie>
                  <Tooltip {...grafanaTooltip} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Visual overlay */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
        <div className="text-sm font-semibold text-slate-200 mb-1">Click map ({device})</div>
        <p className="text-xs text-slate-500 mb-3">Directional — shows where clicks cluster on the page. The whole block scrolls together.</p>
        <div ref={wrapRef} className="relative mx-auto overflow-hidden rounded-lg" style={{ width: frameWidth, maxWidth: '100%' }}>
          <iframe title="Landing page" src={LANDING_URL} className="w-full block" style={{ height: `${FRAME_H}px`, border: 'none' }} />
          <canvas ref={canvasRef} className="absolute top-0 left-0 w-full pointer-events-none" style={{ height: `${FRAME_H}px`, opacity: 0.7 }} />
        </div>
      </div>
    </div>
  );
}
