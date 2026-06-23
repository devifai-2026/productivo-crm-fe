import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import { superAdminAPI } from '../services/api';
import Header from '../components/layout/Header';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';

const inr = (n) => '₹' + (Number(n) || 0).toLocaleString('en-IN');
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

// Product-owner: MRR / revenue dashboard.
export default function Revenue({ onMenuClick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    superAdminAPI.getRevenue()
      .then((r) => setData(r.data?.data || r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (<div><Header title="Revenue" onMenuClick={onMenuClick} /><div className="py-20 flex justify-center"><Spinner size="lg" /></div></div>);
  if (!data) return (<div><Header title="Revenue" onMenuClick={onMenuClick} /><p className="text-gray-400 mt-6">Failed to load revenue.</p></div>);

  const cards = [
    { label: 'MRR', value: inr(data.mrr), icon: 'lucide:trending-up', sub: 'Monthly recurring (normalised)' },
    { label: 'ARR', value: inr(data.arr), icon: 'lucide:bar-chart-3', sub: 'Annual recurring' },
    { label: 'Active Pro', value: data.activePro, icon: 'lucide:crown', sub: 'Paying accounts' },
    { label: 'Churn', value: data.churnRate + '%', icon: 'lucide:trending-down', sub: `${data.expiredPro} expired · ${data.cancelledPro} cancelled` },
  ];

  return (
    <div>
      <Header title="Revenue" subtitle="MRR, ARR, renewals & churn" onMenuClick={onMenuClick} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {cards.map((c) => (
          <Card key={c.label}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{c.label}</span>
              <Icon icon={c.icon} className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-50">{c.value}</div>
            <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">{c.sub}</div>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <Card>
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Subscription revenue</div>
          <div className="text-xl font-bold text-gray-900 dark:text-gray-50">{inr(data.revenue.subscriptions)}</div>
        </Card>
        <Card>
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Add-on revenue</div>
          <div className="text-xl font-bold text-gray-900 dark:text-gray-50">{inr(data.revenue.addons)}</div>
        </Card>
        <Card>
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">This month</div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{inr(data.revenue.thisMonth)}</div>
        </Card>
      </div>

      {/* Renewals due (next 30 days) */}
      <Card padding={false} className="mb-6">
        <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-800 font-semibold text-gray-900 dark:text-gray-100">
          Renewals due (next 30 days) · {data.renewalsDue.length}
        </div>
        {data.renewalsDue.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-gray-400">No renewals in the next 30 days.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b border-gray-100 dark:border-gray-800">
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Account</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Plan</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Expires</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {data.renewalsDue.map((r, i) => (
                  <tr key={i}>
                    <td className="px-5 py-3"><div className="text-sm font-medium text-gray-900 dark:text-gray-100">{r.name}</div><div className="text-xs text-gray-500">{r.email}</div></td>
                    <td className="px-5 py-3 text-sm capitalize">{r.plan}</td>
                    <td className="px-5 py-3 text-sm text-gray-500">{fmtDate(r.expiresAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Recent paid */}
      <Card padding={false}>
        <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-800 font-semibold text-gray-900 dark:text-gray-100">Recent payments</div>
        {(!data.recentPaid || data.recentPaid.length === 0) ? (
          <div className="px-5 py-8 text-center text-sm text-gray-400">No payments yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b border-gray-100 dark:border-gray-800">
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Customer</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Type</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Amount</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Date</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {data.recentPaid.map((p) => (
                  <tr key={p._id}>
                    <td className="px-5 py-3"><div className="text-sm font-medium text-gray-900 dark:text-gray-100">{p.name}</div><div className="text-xs text-gray-500">{p.email}</div></td>
                    <td className="px-5 py-3 text-sm capitalize">{p.type === 'whatsapp_addon' ? 'Add-on' : 'Pro'}</td>
                    <td className="px-5 py-3 text-sm font-medium">{inr(p.amount)}</td>
                    <td className="px-5 py-3 text-sm text-gray-500">{fmtDate(p.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
