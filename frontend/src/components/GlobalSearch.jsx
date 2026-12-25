import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, Loader2, User, Target, FileText, Handshake } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const ICONS = { clients: User, leads: Target, invoices: FileText, deals: Handshake };
const ROUTE = { clients: (r) => `/clients/${r.id}`, leads: () => '/leads', invoices: () => '/invoices', deals: () => '/deals' };

// Navbar search box — hits GET /api/search?q= (debounced) and shows top
// matches grouped by record type. Separate from the Ctrl+K command palette,
// which is for jumping around the app itself rather than finding a record.
export default function GlobalSearch() {
  const navigate = useNavigate();
  const boxRef = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const runSearch = useCallback((q) => {
    if (q.trim().length < 2) { setResults(null); return; }
    setLoading(true);
    api.get('/search', { params: { q } })
      .then(({ data }) => setResults(data.data))
      .catch(() => setResults(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => runSearch(query), 300);
    return () => clearTimeout(t);
  }, [query, runSearch]);

  useEffect(() => {
    function onClickOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const groups = results ? Object.entries(results).filter(([, v]) => v.length > 0) : [];

  return (
    <div ref={boxRef} className="relative hidden md:block w-72">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search clients, leads, invoices..."
        className="input pl-9 py-2 text-sm bg-slate-50 dark:bg-slate-800"
      />
      {loading && <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 animate-spin" />}

      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 mt-2 card p-0 shadow-xl max-h-96 overflow-y-auto z-50">
          {groups.length === 0 && !loading && (
            <p className="text-sm text-slate-400 p-4">No matches for "{query}".</p>
          )}
          {groups.map(([type, items]) => {
            const Icon = ICONS[type];
            return (
              <div key={type}>
                <p className="px-4 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{type}</p>
                {items.map((item) => (
                  <button
                    key={`${type}-${item.id}`}
                    onClick={() => { navigate(ROUTE[type](item)); setOpen(false); setQuery(''); }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Icon size={14} className="text-primary-500 shrink-0" />
                    <span className="truncate">
                      {item.full_name || item.lead_name || item.invoice_number || item.title}
                      {item.client_name && <span className="text-slate-400"> — {item.client_name}</span>}
                    </span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
