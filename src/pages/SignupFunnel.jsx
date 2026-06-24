import { useState, useEffect, useCallback } from 'react';
import { superAdminAPI } from '../services/api';
import { GrafanaShell, GrafanaPanel, GrafanaStat } from '../components/grafana/GrafanaKit';
import { NEON } from '../components/grafana/grafanaTheme';
import Header from '../components/layout/Header';
import Select from '../components/ui/Select';
import Spinner from '../components/ui/Spinner';

// Product-owner: signup-page drop-off funnel (where users abandon signup).
export default function SignupFunnel({ onMenuClick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState('30');

  const load = useCallback(() => {
    setLoading(true);
    superAdminAPI.getSignupFunnel({ days })
      .then((r) => setData(r.data?.data || r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [days]);

  useEffect(() => { load(); }, [load]);

  const steps = data?.steps || [];
  const top = steps[0]?.count || 0;
  const completed = steps.find((s) => s.step === 'completed')?.count || 0;

  return (
    <div>
      <Header title="Signup Funnel" subtitle="Where visitors drop off during signup" onMenuClick={onMenuClick} />

      <div className="flex justify-end mb-5">
        <Select value={days} onChange={(e) => setDays(e.target.value)}
          options={[{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }]} />
      </div>

      {loading ? (
        <div className="py-20 flex justify-center"><Spinner size="lg" /></div>
      ) : !data ? (
        <p className="text-gray-400">Failed to load signup funnel.</p>
      ) : (
        <GrafanaShell>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <GrafanaStat label="Reached signup" value={top} icon="lucide:log-in" accent="blue" />
            <GrafanaStat label="Accounts created" value={completed} icon="lucide:user-check" accent="green" />
            <GrafanaStat label="Signup completion" value={`${top ? ((completed / top) * 100).toFixed(1) : 0}%`} icon="lucide:percent" accent="cyan" sub="of those who reached it" />
            <GrafanaStat label="Errors" value={data.errors || 0} icon="lucide:alert-triangle" accent="red" />
          </div>

          <GrafanaPanel title="Signup drop-off" icon="lucide:filter" accent="violet">
            <div className="space-y-3 py-2">
              {steps.map((s, i) => {
                const prev = i > 0 ? steps[i - 1].count : s.count;
                const dropPct = prev ? Math.round(((prev - s.count) / prev) * 100) : 0;
                return (
                  <div key={s.step} className="flex items-center gap-3">
                    <div className="w-40 text-sm text-slate-300 flex-shrink-0">{s.label}</div>
                    <div className="flex-1 bg-slate-800/60 rounded-lg h-9 relative overflow-hidden">
                      <div className="h-full rounded-lg flex items-center px-3 transition-all"
                        style={{ width: `${Math.max(4, s.pctOfTop)}%`, background: `linear-gradient(90deg, ${NEON.violet}, ${NEON.cyan})` }}>
                        <span className="text-sm font-bold text-white">{s.count}</span>
                      </div>
                    </div>
                    <div className="w-28 text-xs flex-shrink-0 text-right">
                      <span className="text-slate-400">{s.pctOfTop}%</span>
                      {i > 0 && dropPct > 0 && <span className="text-red-400 ml-2">-{dropPct}%</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 mt-3">The red number is the drop-off from the previous step. Big drops show where to fix the flow.</p>
          </GrafanaPanel>
        </GrafanaShell>
      )}
    </div>
  );
}
