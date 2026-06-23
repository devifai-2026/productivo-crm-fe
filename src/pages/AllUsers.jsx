import { useState, useEffect, useCallback } from 'react';
import { Icon } from '@iconify/react';
import { superAdminAPI } from '../services/api';
import Header from '../components/layout/Header';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import SearchBar from '../components/ui/SearchBar';
import Select from '../components/ui/Select';
import Spinner from '../components/ui/Spinner';

const ROLE_COLOR = { product_owner: 'purple', superadmin: 'blue', org_admin: 'amber', employee: 'gray' };
const ROLE_LABEL = { product_owner: 'Product Owner', superadmin: 'Super Admin', org_admin: 'Org Admin', employee: 'Employee' };

// Product-owner view: ALL users across every role (not just superadmins).
export default function AllUsers({ onMenuClick }) {
  const [users, setUsers] = useState([]);
  const [roleCounts, setRoleCounts] = useState({});
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 50 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 50 };
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      const res = await superAdminAPI.getAllUsers(params);
      const data = res.data?.data || res.data;
      setUsers(data.users || []);
      setRoleCounts(data.roleCounts || {});
      setPagination(data.pagination || { total: 0, page: 1, pages: 1, limit: 50 });
    } catch {
      setUsers([]);
    }
    setLoading(false);
  }, [search, roleFilter]);

  useEffect(() => { fetchUsers(1); }, [fetchUsers]);

  return (
    <div>
      <Header title="All Users" subtitle={`${pagination.total} across all roles`} onMenuClick={onMenuClick} />

      {/* Per-role summary chips */}
      <div className="flex flex-wrap gap-2 mb-5">
        {Object.entries(roleCounts).map(([role, count]) => (
          <span key={role} className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
            <Badge color={ROLE_COLOR[role] || 'gray'}>{ROLE_LABEL[role] || role}</Badge>
            {count}
          </span>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="flex-1">
          <SearchBar value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email..." />
        </div>
        <Select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          options={[
            { value: '', label: 'All Roles' },
            { value: 'product_owner', label: 'Product Owner' },
            { value: 'superadmin', label: 'Super Admin' },
            { value: 'org_admin', label: 'Org Admin' },
            { value: 'employee', label: 'Employee' },
          ]}
        />
      </div>

      <Card padding={false}>
        {loading ? (
          <div className="py-20 flex justify-center"><Spinner size="lg" /></div>
        ) : users.length === 0 ? (
          <div className="py-20 text-center">
            <Icon icon="lucide:users" className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 dark:text-gray-500">No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider px-5 py-3">User</th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider px-5 py-3">Role</th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider px-5 py-3">Organization</th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider px-5 py-3">Plan</th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider px-5 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider px-5 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{u.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge color={ROLE_COLOR[u.role] || 'gray'}>{ROLE_LABEL[u.role] || u.role}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {u.orgName || <span className="text-gray-400 italic">No org</span>}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-gray-600 dark:text-gray-400 capitalize">{u.plan || '—'}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full
                        ${u.isActive
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                          : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                        }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Page {pagination.page} of {pagination.pages} ({pagination.total} users)
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => fetchUsers(pagination.page - 1)} disabled={pagination.page <= 1}>Previous</Button>
              <Button size="sm" variant="outline" onClick={() => fetchUsers(pagination.page + 1)} disabled={pagination.page >= pagination.pages}>Next</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
