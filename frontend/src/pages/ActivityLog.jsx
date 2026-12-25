import { useEffect, useState, useMemo } from 'react';
import { ScrollText, Search } from 'lucide-react';
import api from '../services/api';
import { StatusBadge } from '../components/Common';
import Avatar from '../components/Avatar';

const ACTION_COLORS = {
  Created: 'active', Updated: 'In Progress', Deleted: 'high', Login: 'Resolved', Logout: 'inactive',
};

// Read-only audit trail — every Created/Updated/Deleted/Login/Logout event
// the backend already logs to activity_logs, surfaced here so an Admin can
// see "who did what, when" without touching the database directly.
export default function ActivityLog() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  useEffect(() => {
    api.get('/activity-logs')
      .then(({ data }) => setRows(data.data))
      .finally(() => setLoading(false));
  }, []);

  const modules = useMemo(() => [...new Set(rows.map((r) => r.module).filter(Boolean))], [rows]);

  const filtered = rows.filter((r) => {
    if (moduleFilter && r.module !== moduleFilter) return false;
    if (actionFilter && r.action !== actionFilter) return false;
    if (search && !`${r.description} ${r.user_name}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-slate-500">
          <ScrollText size={18} />
          <span className="text-sm">{filtered.length} event{filtered.length !== 1 ? 's' : ''} logged</span>
        </div>
        <div className="flex flex-1 sm:flex-initial gap-2 max-w-xl">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search activity..." className="input pl-9" />
          </div>
          <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="input w-36">
            <option value="">All Modules</option>
            {modules.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="input w-32">
            <option value="">All Actions</option>
            {Object.keys(ACTION_COLORS).map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-0">
        <div className="max-h-[70vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {loading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-14 m-3" />)}
          {!loading && filtered.length === 0 && (
            <p className="text-center py-10 text-slate-400 text-sm">No activity recorded yet.</p>
          )}
          {!loading && filtered.map((r) => (
            <div key={r.id} className="flex items-start gap-3 px-5 py-3.5">
              <Avatar name={r.user_name || 'System'} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-sm">
                  <span className="font-medium">{r.user_name || 'System'}</span>{' '}
                  <span className="text-slate-500 dark:text-slate-400">{r.description}</span>
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {r.module && <span className="uppercase tracking-wide">{r.module}</span>}
                  {r.module && ' · '}
                  {new Date(r.created_at).toLocaleString()}
                </p>
              </div>
              <StatusBadge value={ACTION_COLORS[r.action] || r.action} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
