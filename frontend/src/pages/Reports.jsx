import { useState } from 'react';
import { FileDown, FileSpreadsheet, Printer, Search } from 'lucide-react';
import api from '../services/api';
import { exportToCSV, exportToExcel } from '../utils/exportUtils';
import { useToast } from '../context/ToastContext';

const REPORT_TYPES = [
  { value: 'clients', label: 'Client Report' },
  { value: 'leads', label: 'Lead Report' },
  { value: 'deals', label: 'Sales / Deal Report' },
  { value: 'invoices', label: 'Invoice Report' },
  { value: 'payments', label: 'Payment Report' },
  { value: 'tasks', label: 'Task Report' },
  { value: 'tickets', label: 'Customer Support Report' },
];

export default function Reports() {
  const toast = useToast();
  const [type, setType] = useState('clients');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);

  const runReport = async () => {
    setLoading(true);
    try {
      const params = {};
      if (from && to) { params.from = from; params.to = to; }
      const { data } = await api.get(`/reports/${type}`, { params });
      setRows(data.data);
      if (data.data.length === 0) toast.info('No records found for the selected filters.');
    } catch { toast.error('Failed to generate report.'); }
    finally { setLoading(false); }
  };

  const reportLabel = REPORT_TYPES.find((r) => r.value === type)?.label || 'Report';
  const columns = rows && rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Report Type</label>
          <select className="input w-56" value={type} onChange={(e) => { setType(e.target.value); setRows(null); }}>
            {REPORT_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
        <div><label className="label">From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label">To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <button onClick={runReport} disabled={loading} className="btn-primary"><Search size={16} /> {loading ? 'Loading...' : 'Generate Report'}</button>

        {rows && rows.length > 0 && (
          <div className="flex gap-2 ml-auto">
            <button onClick={() => exportToCSV(rows, `${type}_report`)} className="btn-secondary"><FileDown size={15} /> CSV</button>
            <button onClick={() => exportToExcel(rows, `${type}_report`, reportLabel)} className="btn-secondary"><FileSpreadsheet size={15} /> Excel</button>
            <button onClick={() => window.print()} className="btn-secondary"><Printer size={15} /> Print</button>
          </div>
        )}
      </div>

      {rows === null && !loading && (
        <div className="card text-center py-16 text-slate-400">Choose a report type and click "Generate Report" to see results.</div>
      )}

      {rows && rows.length === 0 && (
        <div className="card text-center py-16 text-slate-400">No records found for this report / date range.</div>
      )}

      {rows && rows.length > 0 && (
        <div className="card">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold">{reportLabel}</h3>
            <span className="text-sm text-slate-400">{rows.length} record(s)</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr>{columns.map((c) => <th key={c}>{c.replace(/_/g, ' ')}</th>)}</tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    {columns.map((c) => <td key={c}>{r[c] === null || r[c] === undefined ? '—' : String(r[c])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
