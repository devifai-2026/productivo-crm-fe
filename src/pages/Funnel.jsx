import { useState, useEffect, useCallback } from 'react';
import { Icon } from '@iconify/react';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { superAdminAPI } from '../services/api';
import { NEON, grafanaTooltip } from '../components/grafana/grafanaTheme';
import Header from '../components/layout/Header';
import Card from '../components/ui/Card';
import Select from '../components/ui/Select';
import Spinner from '../components/ui/Spinner';

const DONUT_COLORS = [NEON.blue, NEON.green, NEON.amber, NEON.cyan, NEON.red, NEON.violet];

// Product-owner: acquisition funnel (visits → signups → paid) + ad attribution.
export default function Funnel({ onMenuClick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState('30');
  const [loc, setLoc] = useState('');        // applied location search
  const [locInput, setLocInput] = useState(''); // input box value

  const load = useCallback(() => {
    setLoading(true);
    superAdminAPI.getFunnel({ days, ...(loc ? { loc } : {}) })
      .then((r) => setData(r.data?.data || r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [days, loc]);

  useEffect(() => { load(); }, [load]);

  const s = data?.stages || {};
  const r = data?.rates || {};
  const steps = [
    { label: 'Visitors', value: s.uniqueVisitors, sub: `${s.visits || 0} total visits`, color: '#818CF8', icon: 'lucide:eye' },
    { label: 'Enquiries', value: s.enquiries, sub: 'contact form', color: '#A78BFA', icon: 'lucide:mail' },
    { label: 'Signups', value: s.signups, sub: `${r.visitToSignup || 0}% of visitors`, color: '#7C3AED', icon: 'lucide:user-plus' },
    { label: 'Paid', value: s.paid, sub: `${r.signupToPaid || 0}% of signups`, color: '#22D3EE', icon: 'lucide:crown' },
  ];
  const maxVal = Math.max(1, ...steps.map((x) => x.value || 0));

  return (
    <div>
      <Header title="Acquisition Funnel" subtitle="Visits → signups → paid, by campaign" onMenuClick={onMenuClick} />

      <div className="flex flex-wrap justify-end items-center gap-2 mb-5">
        <form
          onSubmit={(e) => { e.preventDefault(); setLoc(locInput.trim()); }}
          className="flex items-center gap-2"
        >
          <input
            value={locInput}
            onChange={(e) => setLocInput(e.target.value)}
            placeholder="Search city / region / ISP…"
            className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 w-56"
          />
          <button type="submit" className="px-3 py-2 text-sm rounded-lg bg-blue-600 text-white">Search</button>
          {loc && (
            <button type="button" onClick={() => { setLoc(''); setLocInput(''); }} className="px-2 py-2 text-sm text-gray-500 hover:text-gray-700">Clear</button>
          )}
        </form>
        <Select value={days} onChange={(e) => setDays(e.target.value)}
          options={[{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }]} />
      </div>

      {loading ? (
        <div className="py-20 flex justify-center"><Spinner size="lg" /></div>
      ) : !data ? (
        <p className="text-gray-400">Failed to load funnel.</p>
      ) : (
        <>
          {/* Funnel bars */}
          <Card className="mb-6">
            <div className="space-y-3">
              {steps.map((step) => (
                <div key={step.label} className="flex items-center gap-3">
                  <div className="w-24 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 flex-shrink-0">
                    <Icon icon={step.icon} className="w-4 h-4" style={{ color: step.color }} />{step.label}
                  </div>
                  <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-lg h-9 relative overflow-hidden">
                    <div className="h-full rounded-lg transition-all flex items-center px-3"
                      style={{ width: `${Math.max(6, ((step.value || 0) / maxVal) * 100)}%`, background: `linear-gradient(90deg, ${step.color}, ${step.color}cc)` }}>
                      <span className="text-sm font-bold text-white">{step.value || 0}</span>
                    </div>
                  </div>
                  <div className="w-32 text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">{step.sub}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 text-sm text-gray-500">
              Overall visitor → paid conversion: <span className="font-bold text-gray-900 dark:text-gray-100">{r.visitToPaid || 0}%</span>
            </div>
          </Card>

          {/* Daily trend (Grafana-style area chart) */}
          <Card className="mb-6">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Daily visits & conversions</div>
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <AreaChart data={data.daily || []} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gV" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={NEON.blue} stopOpacity={0.5} /><stop offset="100%" stopColor={NEON.blue} stopOpacity={0} /></linearGradient>
                    <linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={NEON.violet} stopOpacity={0.5} /><stop offset="100%" stopColor={NEON.violet} stopOpacity={0} /></linearGradient>
                    <linearGradient id="gP" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={NEON.cyan} stopOpacity={0.5} /><stop offset="100%" stopColor={NEON.cyan} stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(d) => (d || '').slice(5)} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} width={32} />
                  <Tooltip {...grafanaTooltip} />
                  <Area type="monotone" dataKey="visits" name="Visits" stroke={NEON.blue} fill="url(#gV)" strokeWidth={2} />
                  <Area type="monotone" dataKey="signups" name="Signups" stroke={NEON.violet} fill="url(#gS)" strokeWidth={2} />
                  <Area type="monotone" dataKey="paid" name="Paid" stroke={NEON.cyan} fill="url(#gP)" strokeWidth={2} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Device + OS donuts */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {[
              { title: 'By device', rows: data.byDevice },
              { title: 'By OS', rows: data.byOs },
            ].map((chart) => (
              <Card key={chart.title}>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">{chart.title}</div>
                {(!chart.rows || chart.rows.length === 0) ? (
                  <p className="text-sm text-gray-400 py-10 text-center">No data yet.</p>
                ) : (
                  <div style={{ width: '100%', height: 220 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={chart.rows} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                          {chart.rows.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />)}
                        </Pie>
                        <Tooltip {...grafanaTooltip} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>
            ))}
          </div>

          {/* By region (geo) */}
          <Card className="mb-6">
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Top regions (by visits)</div>
            {(!data.byGeo || data.byGeo.length === 0) ? (
              <p className="text-sm text-gray-400 py-10 text-center">No location data yet.</p>
            ) : (
              <div style={{ width: '100%', height: Math.max(180, data.byGeo.length * 26) }}>
                <ResponsiveContainer>
                  <BarChart data={data.byGeo} layout="vertical" margin={{ left: 8, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
                    <YAxis type="category" dataKey="location" width={150} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip {...grafanaTooltip} />
                    <Bar dataKey="visits" name="Visits" fill={NEON.blue} radius={[0, 4, 4, 0]} />
                    <Bar dataKey="paid" name="Paid" fill={NEON.cyan} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* By campaign */}
          <Card padding={false}>
            <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-800 font-semibold text-gray-900 dark:text-gray-100">By campaign (ad attribution)</div>
            {(!data.byCampaign || data.byCampaign.length === 0) ? (
              <div className="px-5 py-8 text-center text-sm text-gray-400">No visits tracked yet in this period.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-gray-100 dark:border-gray-800">
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Campaign</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Source</th>
                    <th className="text-right text-xs font-medium text-gray-500 uppercase px-5 py-3">Visits</th>
                    <th className="text-right text-xs font-medium text-gray-500 uppercase px-5 py-3">Signups</th>
                    <th className="text-right text-xs font-medium text-gray-500 uppercase px-5 py-3">Paid</th>
                    <th className="text-right text-xs font-medium text-gray-500 uppercase px-5 py-3">Conv %</th>
                  </tr></thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {data.byCampaign.map((c, i) => (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="px-5 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">{c.campaign}</td>
                        <td className="px-5 py-3 text-sm text-gray-500">{c.source || '—'}</td>
                        <td className="px-5 py-3 text-sm text-right">{c.visits}</td>
                        <td className="px-5 py-3 text-sm text-right">{c.signups}</td>
                        <td className="px-5 py-3 text-sm text-right font-medium">{c.paid}</td>
                        <td className="px-5 py-3 text-sm text-right text-gray-500">{c.visits ? ((c.paid / c.visits) * 100).toFixed(1) : 0}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Recent visits — IP, location, timestamp */}
          <Card padding={false} className="mt-6">
            <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-800 font-semibold text-gray-900 dark:text-gray-100">Recent visits</div>
            {(!data.recentVisits || data.recentVisits.length === 0) ? (
              <div className="px-5 py-8 text-center text-sm text-gray-400">No visits tracked yet in this period.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-gray-100 dark:border-gray-800">
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Time</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">IP</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Location</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">ISP</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Type</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Device</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Campaign</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Converted</th>
                  </tr></thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {data.recentVisits.map((v, i) => (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="px-5 py-3 text-sm text-gray-500 whitespace-nowrap">{v.at ? new Date(v.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                        <td className="px-5 py-3 text-sm font-mono text-gray-600 dark:text-gray-400">{v.ip || '—'}</td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{v.location || '—'}</td>
                        <td className="px-5 py-3 text-sm text-gray-500 max-w-[160px] truncate" title={v.isp}>{v.isp || '—'}</td>
                        <td className="px-5 py-3 text-sm">
                          {v.isHosting
                            ? <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400">Datacenter</span>
                            : v.isProxy
                              ? <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400">Proxy</span>
                              : v.isMobile
                                ? <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">Mobile</span>
                                : <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">Broadband</span>}
                        </td>
                        <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400 capitalize whitespace-nowrap">{[v.device, v.os].filter(Boolean).join(' · ') || '—'}</td>
                        <td className="px-5 py-3 text-sm text-gray-900 dark:text-gray-100">{v.campaign}<span className="text-gray-400"> · {v.source || '—'}</span></td>
                        <td className="px-5 py-3 text-sm">
                          {v.converted
                            ? <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${v.converted === 'paid' ? 'bg-cyan-50 text-cyan-700 dark:bg-cyan-900/20 dark:text-cyan-400' : 'bg-violet-50 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400'}`}>{v.converted}</span>
                            : <span className="text-gray-400">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
