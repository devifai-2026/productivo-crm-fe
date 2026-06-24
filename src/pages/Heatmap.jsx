import { useState, useEffect, useRef, useCallback } from 'react';
import h337 from 'heatmap.js';
import { superAdminAPI } from '../services/api';
import Header from '../components/layout/Header';
import Card from '../components/ui/Card';
import Select from '../components/ui/Select';
import Spinner from '../components/ui/Spinner';

const LANDING_URL = 'https://productivo.in/';

// Product-owner: first-party click heatmap over a live iframe of the landing page.
export default function Heatmap({ onMenuClick }) {
  const [device, setDevice] = useState('desktop');
  const [days, setDays] = useState('30');
  const [data, setData] = useState({ points: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const overlayRef = useRef(null);
  const heatRef = useRef(null);

  const load = useCallback(() => {
    setLoading(true);
    superAdminAPI.getHeatmap({ device, days, path: '/' })
      .then((r) => setData(r.data?.data || { points: [], total: 0 }))
      .catch(() => setData({ points: [], total: 0 }))
      .finally(() => setLoading(false));
  }, [device, days]);

  useEffect(() => { load(); }, [load]);

  // Render the heatmap whenever data or container size changes.
  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;
    el.innerHTML = '';
    // Larger radius + higher opacity so even a handful of clicks are clearly visible.
    heatRef.current = h337.create({ container: el, radius: 45, maxOpacity: 0.75, minOpacity: 0.15, blur: 0.9 });
    const draw = () => {
      const w = el.clientWidth || el.offsetWidth;
      const h = el.clientHeight || el.offsetHeight;
      if (!w || !h) return;
      const pts = (data.points || []).map((p) => ({
        x: Math.round((p.x / 100) * w),
        y: Math.round((p.y / 100) * h),
        value: p.value,
      }));
      const max = Math.max(2, pts.reduce((m, p) => Math.max(m, p.value), 1));
      heatRef.current.setData({ max, data: pts });
    };
    // The iframe + overlay height settle a beat after mount — redraw a few times.
    draw();
    const t1 = setTimeout(draw, 400);
    const t2 = setTimeout(draw, 1200);
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => { clearTimeout(t1); clearTimeout(t2); ro.disconnect(); };
  }, [data]);

  // Frame width by device, to align % coords with how visitors actually saw the page.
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
        <div className="relative mx-auto" style={{ width: frameWidth, maxWidth: '100%' }}>
          <iframe
            title="Landing page"
            src={LANDING_URL}
            className="w-full block"
            style={{ height: '1400px', border: 'none' }}
          />
          {/* Heatmap overlay — explicit height matching the iframe so the canvas
              sizes correctly (inset-0 alone can collapse to 0 height). */}
          <div
            ref={overlayRef}
            className="absolute top-0 left-0 w-full pointer-events-none"
            style={{ height: '1400px' }}
          />
        </div>
      </Card>

      <p className="text-xs text-gray-400 mt-3">
        Click coordinates are normalised to viewport width and bucketed by device, so the overlay aligns with how visitors saw the page.
      </p>
    </div>
  );
}
