import { useState, useEffect, useCallback } from 'react';
import { Icon } from '@iconify/react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { superAdminAPI } from '../services/api';
import { GrafanaShell, GrafanaPanel, GrafanaStat, GrafanaBar, GrafanaDonut } from '../components/grafana/GrafanaKit';
import GeoMap from '../components/superadmin/GeoMap';
import VisitorModal from '../components/superadmin/VisitorModal';
import { NEON, grafanaTooltip } from '../components/grafana/grafanaTheme';
import Header from '../components/layout/Header';
import Select from '../components/ui/Select';
import Spinner from '../components/ui/Spinner';

// Time-range options. minutes-based slots for short windows, days for long.
const RANGES = [
  { value: '30m', label: 'Last 30 min', minutes: 30 },
  { value: '12h', label: 'Last 12 hours', minutes: 720 },
  { value: '24h', label: 'Last 24 hours', minutes: 1440 },
  { value: '7d', label: 'Last 7 days', days: 7 },
  { value: '30d', label: 'Last 30 days', days: 30 },
  { value: '90d', label: 'Last 90 days', days: 90 },
];

export default function Funnel({ onMenuClick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('24h');
  const [loc, setLoc] = useState('');
  const [locInput, setLocInput] = useState('');
  const [openVisitor, setOpenVisitor] = useState(null); // anonId for the drill-down modal

  const load = useCallback(() => {
    setLoading(true);
    const r = RANGES.find((x) => x.value === range) || RANGES[2];
    const params = r.minutes ? { minutes: r.minutes } : { days: r.days };
    if (loc) params.loc = loc;
    superAdminAPI.getFunnel(params)
      .then((res) => setData(res.data?.data || res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [range, loc]);

  useEffect(() => { load(); }, [load]);

  const s = data?.stages || {};
  const rt = data?.rates || {};

  return (
    <div>
      <Header title="Acquisition Funnel" subtitle="Visits → signups → paid, by campaign & geo" onMenuClick={onMenuClick} />

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <form onSubmit={(e) => { e.preventDefault(); setLoc(locInput.trim()); }} className="flex items-center gap-2">
          <input value={locInput} onChange={(e) => setLocInput(e.target.value)} placeholder="Search city / region / ISP…"
            className="px-3 py-2 text-sm rounded-lg bg-[#0b1020] border border-cyan-500/20 text-gray-100 w-56" />
          <button type="submit" className="px-3 py-2 text-sm rounded-lg bg-cyan-600/80 text-white">Search</button>
          {loc && <button type="button" onClick={() => { setLoc(''); setLocInput(''); }} className="px-2 py-2 text-sm text-gray-400">Clear</button>}
        </form>
        <Select value={range} onChange={(e) => setRange(e.target.value)} options={RANGES.map((r) => ({ value: r.value, label: r.label }))} />
      </div>

      {loading ? (
        <div className="py-20 flex justify-center"><Spinner size="lg" /></div>
      ) : !data ? (
        <p className="text-gray-400">Failed to load funnel.</p>
      ) : (
        <GrafanaShell>
          {/* Funnel stat row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
            <GrafanaStat label="Visitors" value={s.uniqueVisitors ?? 0} icon="lucide:eye" accent="blue" sub={`${s.visits || 0} total visits`} />
            <GrafanaStat label="Enquiries" value={s.enquiries ?? 0} icon="lucide:mail" accent="violet" sub="contact form" />
            <GrafanaStat label="Signups" value={s.signups ?? 0} icon="lucide:user-plus" accent="green" sub={`${rt.visitToSignup || 0}% of visitors`} />
            <GrafanaStat label="Paid" value={s.paid ?? 0} icon="lucide:crown" accent="cyan" sub={`${rt.signupToPaid || 0}% of signups`} />
            <GrafanaStat label="Visit → Paid" value={`${rt.visitToPaid || 0}%`} icon="lucide:target" accent="amber" sub="overall conversion" />
          </div>

          {/* Requests / visits over time (premium area chart) */}
          <GrafanaPanel title="Visits over time" icon="lucide:activity" accent="cyan" className="mb-4"
            right={<span className="text-[10px] font-mono text-slate-500">{(data.timeline || []).length} points</span>}>
            <div style={{ height: 240 }}>
              <ResponsiveContainer>
                <AreaChart data={data.timeline || []} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fVisits" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={NEON.cyan} stopOpacity={0.45} />
                      <stop offset="100%" stopColor={NEON.cyan} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="t" tick={{ fontSize: 10, fill: '#64748b' }} minTickGap={28} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} width={34} />
                  <Tooltip {...grafanaTooltip} />
                  <Area type="monotone" dataKey="visits" name="Visits" stroke={NEON.cyan} strokeWidth={2.5} fill="url(#fVisits)" dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GrafanaPanel>

          {/* Device + OS donuts */}
          <div className="grid lg:grid-cols-2 gap-4 mb-4">
            <GrafanaPanel title="By device" icon="lucide:smartphone" accent="blue">
              <GrafanaDonut data={(data.byDevice || []).map((d) => ({ name: d.name, value: d.value }))} />
            </GrafanaPanel>
            <GrafanaPanel title="By OS" icon="lucide:cpu" accent="violet">
              <GrafanaDonut data={(data.byOs || []).map((d) => ({ name: d.name, value: d.value }))} />
            </GrafanaPanel>
          </div>

          {/* Campaign bar */}
          <GrafanaPanel title="By campaign (ad attribution)" icon="lucide:megaphone" accent="green" className="mb-4">
            <GrafanaBar data={(data.byCampaign || []).map((c) => ({ name: c.campaign, value: c.visits }))} dataKey="value" />
          </GrafanaPanel>

          {/* Visitor map */}
          <GrafanaPanel title="Visitor map" icon="lucide:map-pin" accent="amber" className="mb-4"
            right={<span className="text-[10px] font-mono text-slate-500">{(data.byGeo || []).filter((g) => g.lat != null).length} located</span>}>
            <GeoMap points={data.byGeo || []} />
          </GrafanaPanel>

          {/* Recent visits — grouped by visitor with a count */}
          <GrafanaPanel title="Recent visitors" icon="lucide:users" accent="cyan" dense
            right={<span className="text-[10px] font-mono text-slate-500">{(data.recentVisits || []).length} unique</span>}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800">
                  <th className="px-3 py-2">Last seen</th><th className="px-3 py-2">Visits</th><th className="px-3 py-2">Time</th><th className="px-3 py-2">Location</th>
                  <th className="px-3 py-2">ISP</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Device</th>
                  <th className="px-3 py-2">Campaign</th><th className="px-3 py-2">Converted</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-800/60">
                  {(data.recentVisits || []).map((v, i) => (
                    <tr key={i} className="hover:bg-white/5 cursor-pointer" onClick={() => v.anonId && setOpenVisitor(v.anonId)} title="View this visitor's session & heatmap">
                      <td className="px-3 py-2 text-slate-400 whitespace-nowrap">{v.at ? new Date(v.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                      <td className="px-3 py-2">{v.count > 1 ? <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-300">×{v.count}</span> : <span className="text-slate-500">1</span>}</td>
                      <td className="px-3 py-2 text-slate-400 whitespace-nowrap">{v.durationSec ? (v.durationSec < 60 ? `${v.durationSec}s` : `${Math.floor(v.durationSec / 60)}m ${v.durationSec % 60}s`) : '—'}</td>
                      <td className="px-3 py-2 text-slate-300">{v.location || '—'}</td>
                      <td className="px-3 py-2 text-slate-400 max-w-[150px] truncate" title={v.isp}>{v.isp || '—'}</td>
                      <td className="px-3 py-2">
                        {v.isHosting ? <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/15 text-red-300">Datacenter</span>
                          : v.isProxy ? <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">Proxy</span>
                          : v.isMobile ? <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">Mobile</span>
                          : <span className="text-xs px-2 py-0.5 rounded-full bg-slate-500/15 text-slate-300">Broadband</span>}
                      </td>
                      <td className="px-3 py-2 text-slate-400 capitalize whitespace-nowrap">{[v.device, v.os].filter(Boolean).join(' · ') || '—'}</td>
                      <td className="px-3 py-2 text-slate-300">{v.campaign}</td>
                      <td className="px-3 py-2">{v.converted ? <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300">{v.converted}</span> : <span className="text-slate-600">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GrafanaPanel>
        </GrafanaShell>
      )}

      {openVisitor && <VisitorModal anonId={openVisitor} onClose={() => setOpenVisitor(null)} />}
    </div>
  );
}
