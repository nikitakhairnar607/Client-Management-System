import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import CommandPalette from '../components/CommandPalette';
import Breadcrumbs from '../components/Breadcrumbs';

const TITLES = {
  '/': 'Dashboard',
  '/clients': 'Client Management',
  '/leads': 'Lead Management',
  '/deals': 'Sales Pipeline',
  '/tasks': 'Tasks & Follow-ups',
  '/meetings': 'Meetings',
  '/communications': 'Communication Log',
  '/invoices': 'Invoices & Payments',
  '/catalog': 'Products & Services',
  '/documents': 'Documents',
  '/tickets': 'Support Tickets',
  '/employees': 'Employees & Team',
  '/reports': 'Reports & Analytics',
  '/activity-log': 'Activity Log',
  '/settings': 'Settings',
};

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();
  const title = TITLES[pathname] || Object.entries(TITLES).find(([p]) => pathname.startsWith(p) && p !== '/')?.[1] || 'Nexus CRM';

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 print:bg-white">
      <div className="print:hidden">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="print:hidden">
          <Navbar title={title} />
        </div>
        <main className="p-6 max-w-[1600px] mx-auto print:p-0">
          <div className="print:hidden"><Breadcrumbs /></div>
          <Outlet />
        </main>
      </div>
      <CommandPalette />
    </div>
  );
}
