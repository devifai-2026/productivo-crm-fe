import { useState, useEffect, useCallback } from 'react';
import { Icon } from '@iconify/react';
import { superAdminAPI } from '../services/api';
import Header from '../components/layout/Header';
import Card from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import Select from '../components/ui/Select';
import Spinner from '../components/ui/Spinner';

const STATUS_STYLE = {
  pending: 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400',
  approved: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400',
  rejected: 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400',
};
const fmt = (d) => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

// Product-owner: platform-wide phone-change requests.
export default function PhoneRequests({ onMenuClick }) {
  const [data, setData] = useState({ requests: [], counts: {} });
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    superAdminAPI.getPhoneRequests(status ? { status } : {})
      .then((r) => setData(r.data?.data || { requests: [], counts: {} }))
      .catch(() => setData({ requests: [], counts: {} }))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(() => { load(); }, [load]);

  const { requests, counts } = data;

  return (
    <div>
      <Header title="Phone Change Requests" subtitle="Platform-wide phone update requests" onMenuClick={onMenuClick} />

      <div className="flex flex-wrap items-center gap-2 mb-5">
        {['pending', 'approved', 'rejected'].map((s) => (
          <span key={s} className={`inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full ${STATUS_STYLE[s]}`}>
            {s} · {counts[s] || 0}
          </span>
        ))}
        <div className="ml-auto">
          <Select value={status} onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'pending', label: 'Pending' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
            ]} />
        </div>
      </div>

      <Card padding={false}>
        {loading ? (
          <div className="py-20 flex justify-center"><Spinner size="lg" /></div>
        ) : requests.length === 0 ? (
          <div className="py-20 text-center">
            <Icon icon="lucide:phone" className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 dark:text-gray-500">No phone change requests</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Requested by</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Organization</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Current phone</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Reason</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase px-5 py-3">Requested</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {requests.map((r) => (
                  <tr key={r._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={r.userId?.name} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{r.userId?.name || '—'}</p>
                          <p className="text-xs text-gray-500">{r.userId?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{r.organizationId?.name || '—'}</td>
                    <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-400">{r.currentPhone || '—'}</td>
                    <td className="px-5 py-3 text-sm text-gray-500 max-w-[220px] truncate" title={r.reason}>{r.reason || '—'}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_STYLE[r.status] || ''}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-500">{fmt(r.createdAt)}</td>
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
