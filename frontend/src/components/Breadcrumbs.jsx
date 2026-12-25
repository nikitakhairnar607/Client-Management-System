import { Link, useLocation, useParams } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const LABELS = {
  clients: 'Clients', leads: 'Leads', deals: 'Deals Pipeline', tasks: 'Tasks',
  meetings: 'Meetings', communications: 'Communications', invoices: 'Invoices',
  catalog: 'Products & Services', documents: 'Documents', tickets: 'Support Tickets',
  employees: 'Employees', reports: 'Reports', settings: 'Settings', 'activity-log': 'Activity Log',
};

// Builds a trail from the current path, e.g. Home / Clients / #12, so a user
// who followed a deep link (a notification, a search result) can see where
// they landed and jump back up a level without using browser Back.
export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const params = useParams();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) return null;

  const crumbs = segments.map((seg, i) => {
    const path = '/' + segments.slice(0, i + 1).join('/');
    const isId = Object.values(params).includes(seg);
    const label = isId ? `#${seg}` : (LABELS[seg] || seg);
    return { path, label, isLast: i === segments.length - 1 };
  });

  return (
    <nav className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 mb-4">
      <Link to="/" className="flex items-center gap-1 hover:text-primary-600 dark:hover:text-primary-400">
        <Home size={14} />
      </Link>
      {crumbs.map((c) => (
        <span key={c.path} className="flex items-center gap-1.5">
          <ChevronRight size={14} className="text-slate-300 dark:text-slate-600" />
          {c.isLast ? (
            <span className="font-medium text-slate-700 dark:text-slate-200">{c.label}</span>
          ) : (
            <Link to={c.path} className="hover:text-primary-600 dark:hover:text-primary-400">{c.label}</Link>
          )}
        </span>
      ))}
    </nav>
  );
}
