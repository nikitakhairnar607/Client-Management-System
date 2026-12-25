import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, LayoutDashboard, Users, Target, Handshake, CheckSquare, UserCog,
  FileText, Package, LifeBuoy, Settings, CalendarDays, FolderOpen, Phone,
  BarChart3, ScrollText, CornerDownLeft,
} from 'lucide-react';

const PAGES = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/leads', label: 'Leads', icon: Target },
  { to: '/deals', label: 'Deals Pipeline', icon: Handshake },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/meetings', label: 'Meetings', icon: CalendarDays },
  { to: '/communications', label: 'Communications', icon: Phone },
  { to: '/invoices', label: 'Invoices', icon: FileText },
  { to: '/catalog', label: 'Products & Services', icon: Package },
  { to: '/documents', label: 'Documents', icon: FolderOpen },
  { to: '/tickets', label: 'Support Tickets', icon: LifeBuoy },
  { to: '/employees', label: 'Employees', icon: UserCog },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/activity-log', label: 'Activity Log', icon: ScrollText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

// Global Ctrl+K / Cmd+K command palette for jumping to any page without
// touching the sidebar. Mounted once near the app root (DashboardLayout) so
// the shortcut works from anywhere while logged in.
export default function CommandPalette() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const filtered = PAGES.filter((p) => p.label.toLowerCase().includes(query.toLowerCase()));

  const close = useCallback(() => { setOpen(false); setQuery(''); setActiveIndex(0); }, []);

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === 'Escape') {
        close();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [close]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  useEffect(() => { setActiveIndex(0); }, [query]);

  const go = (path) => { navigate(path); close(); };

  const onKeyNav = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex((i) => Math.min(filtered.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter' && filtered[activeIndex]) { go(filtered[activeIndex].to); }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[90] flex items-start justify-center pt-28 px-4" onClick={close}>
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <Search size={16} className="text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyNav}
            placeholder="Jump to a page... (try 'clients', 'reports')"
            className="flex-1 bg-transparent outline-none text-sm"
          />
          <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-400">ESC</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto py-1">
          {filtered.length === 0 && <p className="text-sm text-slate-400 px-4 py-6 text-center">No matching page.</p>}
          {filtered.map((p, i) => (
            <button
              key={p.to}
              onClick={() => go(p.to)}
              onMouseEnter={() => setActiveIndex(i)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left
                ${i === activeIndex ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              <p.icon size={16} className="shrink-0" />
              <span className="flex-1">{p.label}</span>
              {i === activeIndex && <CornerDownLeft size={13} className="text-slate-400" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
