import AnimatedCounter from './AnimatedCounter';

export function KpiCard({ label, value, icon: Icon, color = 'primary', suffix, formatter }) {
  const colorMap = {
    primary: 'from-primary-500 to-primary-600',
    accent: 'from-accent-500 to-accent-600',
    emerald: 'from-emerald-500 to-emerald-600',
    amber: 'from-amber-500 to-amber-600',
    rose: 'from-rose-500 to-rose-600',
    sky: 'from-sky-500 to-sky-600',
  };
  return (
    <div className="card flex items-center gap-4 hover:-translate-y-1 hover:shadow-lg transition-all duration-200">
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorMap[color]} flex items-center justify-center text-white shadow-md shrink-0`}>
        {Icon && <Icon size={22} />}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{label}</p>
        <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 truncate">
          <AnimatedCounter value={value} formatter={formatter} />{!formatter && suffix}
        </p>
      </div>
    </div>
  );
}

const STATUS_COLORS = {
  active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  inactive: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  archived: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500',
  high: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  low: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400',
  New: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400',
  Contacted: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400',
  Qualified: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400',
  'Proposal Sent': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  Negotiation: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',
  Converted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  Lost: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
  Won: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  Pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  'In Progress': 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400',
  Completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  Overdue: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
  Draft: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  Sent: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400',
  Paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  'Partially Paid': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  Cancelled: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500',
  Open: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400',
  Resolved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  Closed: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export function StatusBadge({ value }) {
  const cls = STATUS_COLORS[value] || 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
  return <span className={`badge ${cls}`}>{value}</span>;
}

function scoreColor(score) {
  if (score >= 70) return { bar: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-400' };
  if (score >= 40) return { bar: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-400' };
  return { bar: 'bg-red-500', text: 'text-red-700 dark:text-red-400' };
}

// Small 0-100 score pill with a mini progress bar — shared by client health
// score and lead score, since both are "how good is this record" signals.
export function ScoreBadge({ score, label }) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const { bar, text } = scoreColor(s);
  return (
    <div className="flex items-center gap-2 min-w-[90px]" title={label ? `${label}: ${s}/100` : `${s}/100`}>
      <div className="w-14 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
        <div className={`h-full ${bar} rounded-full transition-all`} style={{ width: `${s}%` }} />
      </div>
      <span className={`text-xs font-semibold ${text}`}>{s}</span>
    </div>
  );
}
