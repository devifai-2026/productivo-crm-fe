import { useState, useEffect, useCallback } from 'react';
import { Icon } from '@iconify/react';
import { superAdminAPI } from '../services/api';
import Header from '../components/layout/Header';
import Card from '../components/ui/Card';
import Select from '../components/ui/Select';
import Spinner from '../components/ui/Spinner';

// Product-owner: acquisition funnel (visits → signups → paid) + ad attribution.
export default function Funnel({ onMenuClick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState('30');

  const load = useCallback(() => {
    setLoading(true);
    superAdminAPI.getFunnel({ days })
      .then((r) => setData(r.data?.data || r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [days]);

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

      <div className="flex justify-end mb-5">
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
