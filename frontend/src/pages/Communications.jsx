import { useEffect, useState, useCallback } from 'react';
import { Plus, Phone, Mail, MessageCircle, MoreHorizontal } from 'lucide-react';
import api from '../services/api';
import Modal from '../components/Modal';
import { useToast } from '../context/ToastContext';

const TYPE_ICON = { Call: Phone, Email: Mail, WhatsApp: MessageCircle, Other: MoreHorizontal };
const emptyForm = { client_id: '', lead_id: '', type: 'Call', notes: '' };

export default function Communications() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [filterClient, setFilterClient] = useState('');

  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/communications', { params: filterClient ? { client_id: filterClient } : {} });
      setRows(data.data);
    } finally { setLoading(false); }
  }, [filterClient]);

  useEffect(() => {
    fetchRows();
    api.get('/clients', { params: { limit: 100 } }).then(({ data }) => setClients(data.data));
    api.get('/leads', { params: { limit: 100 } }).then(({ data }) => setLeads(data.data));
  }, [fetchRows]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.client_id && !form.lead_id) return toast.error('Link this to a client or a lead.');
    try {
      await api.post('/communications', form);
      toast.success('Communication logged.');
      setModalOpen(false);
      setForm(emptyForm);
      fetchRows();
    } catch { toast.error('Failed to log communication.'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <select value={filterClient} onChange={(e) => setFilterClient(e.target.value)} className="input w-56">
          <option value="">All Clients</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
        </select>
        <button onClick={() => { setForm(emptyForm); setModalOpen(true); }} className="btn-primary"><Plus size={16} /> Log Communication</button>
      </div>

      <div className="card">
        {loading && <div className="skeleton h-48" />}
        {!loading && rows.length === 0 && <p className="text-center py-10 text-slate-400">No communication logged yet.</p>}
        {!loading && rows.length > 0 && (
          <ul className="divide-y divide-slate-50 dark:divide-slate-800">
            {rows.map((c) => {
              const Icon = TYPE_ICON[c.type] || MoreHorizontal;
              return (
                <li key={c.id} className="py-3 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 shrink-0">
                    <Icon size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <p className="text-sm font-medium">{c.type}{c.employee_name ? ` · ${c.employee_name}` : ''}</p>
                      <p className="text-xs text-slate-400">{new Date(c.communication_date).toLocaleString()}</p>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{c.notes || '—'}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Communication"
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave}>Save Log</button></>}>
        <form className="grid grid-cols-2 gap-3" onSubmit={handleSave}>
          <div>
            <label className="label">Client</label>
            <select className="input" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value, lead_id: '' })}>
              <option value="">None</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Lead</label>
            <select className="input" value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value, client_id: '' })}>
              <option value="">None</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.lead_name}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Type</label>
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option>Call</option><option>Email</option><option>WhatsApp</option><option>Other</option>
            </select>
          </div>
          <div className="col-span-2"><label className="label">Notes</label><textarea rows={3} className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}
