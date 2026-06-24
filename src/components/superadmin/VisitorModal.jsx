import { useState, useEffect, useRef } from 'react';
import { Icon } from '@iconify/react';
import { superAdminAPI } from '../../services/api';

const LANDING_URL = 'https://productivo.in/';
const FRAME_H = 1400;

function fmtDuration(s) {
  s = Math.round(s || 0);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60), r = s % 60;
  return `${m}m ${r}s`;
}

// Per-lead drill-down: one visitor's session — duration, geo/device, visit
// timeline, and their personal click heatmap over the landing page.
export default function VisitorModal({ anonId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!anonId) return;
    setLoading(true);
    superAdminAPI.getVisitor(anonId)
      .then((r) => setData(r.data?.data || r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [anonId]);

  // Draw this visitor's clicks on the canvas overlay.
  useEffect(() => {
    const wrap = wrapRef.current, canvas = canvasRef.current;
    if (!wrap || !canvas || !data) return;
    const render = () => {
      const w = wrap.clientWidth; if (!w) return;
      canvas.width = w; canvas.height = FRAME_H;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, FRAME_H);
      (data.clicks || []).forEach((p) => {
        const x = (p.x / 100) * w, y = (p.y / 100) * FRAME_H;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 55);
        g.addColorStop(0, 'rgba(34,211,238,0.85)');
        g.addColorStop(1, 'rgba(34,211,238,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 55, 0, Math.PI * 2); ctx.fill();
      });
    };
    render();
    const t = setTimeout(render, 500);
    return () => clearTimeout(t);
  }, [data]);

  return (
    <div className="fixed inset-0 z-[1000] flex items-start justify-center bg-black/70 overflow-y-auto py-8 px-4" onClick={onClose}>
      <div className="w-full max-w-3xl rounded-2xl bg-[#0b1020] ring-1 ring-cyan-500/20 p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-100">Visitor session</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200"><Icon icon="lucide:x" className="w-5 h-5" /></button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-400">Loading…</div>
        ) : !data ? (
          <div className="py-16 text-center text-slate-400">No data for this visitor.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {[
                { label: 'Time on page', value: fmtDuration(data.totalDurationSec) },
                { label: 'Visits', value: data.visitCount },
                { label: 'Location', value: data.location || '—' },
                { label: 'Device', value: [data.device, data.os].filter(Boolean).join(' · ') || '—' },
              ].map((s) => (
                <div key={s.label} className="rounded-lg bg-slate-900/60 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">{s.label}</div>
                  <div className="text-sm font-semibold text-slate-100 mt-1 truncate" title={String(s.value)}>{s.value}</div>
                </div>
              ))}
            </div>

            {data.converted && (
              <div className="mb-4 text-sm text-emerald-400">✓ Converted: {data.converted}</div>
            )}

            <div className="text-xs text-slate-400 mb-2">Their clicks ({(data.clicks || []).length} spots)</div>
            <div ref={wrapRef} className="relative rounded-lg overflow-hidden border border-slate-800" style={{ maxHeight: 420, overflowY: 'auto' }}>
              <iframe title="Landing page" src={LANDING_URL} className="w-full block" style={{ height: FRAME_H, border: 'none' }} />
              <canvas ref={canvasRef} className="absolute top-0 left-0 w-full pointer-events-none" style={{ height: FRAME_H, opacity: 0.75 }} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
