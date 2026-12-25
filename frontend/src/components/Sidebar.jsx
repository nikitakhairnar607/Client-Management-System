import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Users, Target, Handshake, CheckSquare, UserCog,
  FileText, Package, LifeBuoy, Settings, ChevronLeft, ChevronRight, Rocket,
  CalendarDays, FolderOpen, Phone, BarChart3, ScrollText,
} from 'lucide-react';
import { useI18n } from '../context/LanguageContext';

const NAV_ITEMS = [
  { to: '/', key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/clients', key: 'clients', label: 'Clients', icon: Users },
  { to: '/leads', key: 'leads', label: 'Leads', icon: Target },
  { to: '/deals', key: 'deals', label: 'Deals Pipeline', icon: Handshake },
  { to: '/tasks', key: 'tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/meetings', key: 'meetings', label: 'Meetings', icon: CalendarDays },
  { to: '/communications', key: 'communications', label: 'Communications', icon: Phone },
  { to: '/invoices', key: 'invoices', label: 'Invoices', icon: FileText },
  { to: '/catalog', key: 'catalog', label: 'Products & Services', icon: Package },
  { to: '/documents', key: 'documents', label: 'Documents', icon: FolderOpen },
  { to: '/tickets', key: 'tickets', label: 'Support Tickets', icon: LifeBuoy },
  { to: '/employees', key: 'employees', label: 'Employees', icon: UserCog },
  { to: '/reports', key: 'reports', label: 'Reports', icon: BarChart3 },
  { to: '/activity-log', key: 'activityLog', label: 'Activity Log', icon: ScrollText },
  { to: '/settings', key: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const { t } = useI18n();
  return (
    <aside
      className={`h-screen sticky top-0 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800
      flex flex-col transition-all duration-200 ${collapsed ? 'w-[76px]' : 'w-64'}`}
    >
      <div className="h-16 flex items-center px-4 border-b border-slate-100 dark:border-slate-800 gap-2">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-accent-600 flex items-center justify-center text-white shrink-0">
          <Rocket size={18} />
        </div>
        {!collapsed && <span className="font-bold text-lg tracking-tight">Nexus CRM</span>}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {NAV_ITEMS.map(({ to, key, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
               ${isActive
                 ? 'bg-gradient-to-r from-primary-600 to-accent-600 text-white shadow-sm'
                 : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`
            }
            title={collapsed ? (t(key) || label) : undefined}
          >
            <Icon size={19} className="shrink-0" />
            {!collapsed && <span className="truncate">{t(key) || label}</span>}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={() => setCollapsed((c) => !c)}
        className="m-2 flex items-center justify-center gap-2 py-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm"
      >
        {collapsed ? <ChevronRight size={18} /> : <><ChevronLeft size={18} /> Collapse</>}
      </button>
    </aside>
  );
}
