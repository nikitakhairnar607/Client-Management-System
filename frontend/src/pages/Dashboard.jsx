import { useEffect, useState } from 'react';
import {
  Users, UserCheck, UserPlus, Target, Clock, Handshake, Trophy, XCircle, IndianRupee, AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ComposedChart,
} from 'recharts';
import api from '../services/api';
import { KpiCard, StatusBadge } from '../components/Common';

const COLORS = ['#6366f1', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444', '#0ea5e9'];

function formatINR(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(({ data }) => setData(data)).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => <div key={i} className="skeleton h-24" />)}
      </div>
    );
  }

  if (!data) {
    return <p className="text-slate-500">Could not load dashboard data. Is the backend running and connected to MySQL?</p>;
  }

  const { kpis, charts, recent } = data;

  const kpiList = [
    { label: 'Total Clients', value: kpis.totalClients, icon: Users, color: 'primary' },
    { label: 'Active Clients', value: kpis.activeClients, icon: UserCheck, color: 'emerald' },
    { label: 'New This Month', value: kpis.newClientsThisMonth, icon: UserPlus, color: 'sky' },
    { label: 'Total Leads', value: kpis.totalLeads, icon: Target, color: 'accent' },
    { label: 'Pending Follow-ups', value: kpis.pendingFollowups, icon: Clock, color: 'amber' },
    { label: 'Total Deals', value: kpis.totalDeals, icon: Handshake, color: 'primary' },
    { label: 'Won Deals', value: kpis.wonDeals, icon: Trophy, color: 'emerald' },
    { label: 'Lost Deals', value: kpis.lostDeals, icon: XCircle, color: 'rose' },
    { label: 'Total Revenue', value: Number(kpis.totalRevenue), formatter: formatINR, icon: IndianRupee, color: 'emerald' },
    { label: 'Pending Payments', value: Number(kpis.pendingPayments), formatter: formatINR, icon: AlertCircle, color: 'amber' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiList.map((k) => <KpiCard key={k.label} {...k} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-semibold mb-4">Monthly Revenue</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={charts.monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip formatter={(v) => formatINR(v)} />
              <Line type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-4">Client Growth</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={charts.clientGrowth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="clients" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-4">Lead Conversion Funnel</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={charts.leadConversion} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" fontSize={12} allowDecimals={false} />
              <YAxis type="category" dataKey="status" fontSize={12} width={100} />
              <Tooltip />
              <Bar dataKey="count" fill="#6366f1" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-4">Deal Status Breakdown</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={charts.dealStatus} dataKey="count" nameKey="stage" outerRadius={90} label>
                {charts.dealStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card lg:col-span-2">
          <h3 className="font-semibold mb-1">Sales Forecast</h3>
          <p className="text-xs text-slate-400 mb-4">Actual won revenue (last 6 months) vs. weighted pipeline forecast (next 6 months).</p>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={charts.salesForecast}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip formatter={(v) => formatINR(v)} />
              <Legend />
              <Bar dataKey="actual" name="Actual (Won)" fill="#10b981" radius={[6, 6, 0, 0]} barSize={28} />
              <Line type="monotone" dataKey="forecast" name="Forecast (Pipeline)" stroke="#f59e0b" strokeWidth={2.5} strokeDasharray="5 4" dot={{ r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card">
          <h3 className="font-semibold mb-3">Recent Clients</h3>
          <ul className="space-y-2">
            {recent.recentClients.map((c) => (
              <li key={c.id} className="flex justify-between items-center text-sm py-1.5">
                <span className="truncate">{c.full_name}</span>
                <StatusBadge value={c.status} />
              </li>
            ))}
            {recent.recentClients.length === 0 && <p className="text-sm text-slate-400">No clients yet.</p>}
          </ul>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-3">Today's Tasks</h3>
          <ul className="space-y-2">
            {recent.todaysTasks.map((t) => (
              <li key={t.id} className="flex justify-between items-center text-sm py-1.5">
                <span className="truncate">{t.title}</span>
                <StatusBadge value={t.status} />
              </li>
            ))}
            {recent.todaysTasks.length === 0 && <p className="text-sm text-slate-400">No tasks due today.</p>}
          </ul>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-3">Recent Activity</h3>
          <ul className="space-y-2">
            {recent.recentActivities.slice(0, 6).map((a) => (
              <li key={a.id} className="text-sm py-1.5 border-b border-slate-50 dark:border-slate-800 last:border-0">
                <span className="text-slate-500 dark:text-slate-400">{a.description}</span>
              </li>
            ))}
            {recent.recentActivities.length === 0 && <p className="text-sm text-slate-400">No recent activity.</p>}
          </ul>
        </div>
      </div>
    </div>
  );
}
