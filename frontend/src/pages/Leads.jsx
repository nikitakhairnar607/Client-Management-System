import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, ArrowRightCircle } from 'lucide-react';
import api from '../services/api';
import { StatusBadge, ScoreBadge } from '../components/Common';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';

const STATUSES = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost'];
const emptyForm = { lead_name: '', company: '', email: '', phone: '', source: '', status: 'New', priority: 'medium', estimated_value: 0, follow_up_date: '', notes: '' };

export default function Leads() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/leads', { params: { search, status, limit: 50 } });
      setRows(data.data);
    } finally { setLoading(false); }
  }, [search, status]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  const openCreate = () => { setForm(emptyForm); setEditingId(null); setModalOpen(true); };
  const openEdit = (l) => { setForm({ ...emptyForm, ...l, follow_up_date: l.follow_up_date?.slice(0, 10) || '' }); setEditingId(l.id); setModalOpen(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) { await api.put(`/leads/${editingId}`, form); toast.success('Lead updated.'); }
      else { await api.post('/leads', form); toast.success('Lead created.'); }
      setModalOpen(false);
      fetchLeads();
    } catch { toast.error('Failed to save lead.'); }
    finally { setSaving(false); }
  };

  const handleConvert = async (id) => {
    try {
      await api.post(`/leads/${id}/convert`);
      toast.success('Lead converted to client!');
      fetchLeads();
    } catch (err) { toast.error(err.response?.data?.message || 'Conversion failed.'); }
  };

  const handleDelete = async () => {
    try { await api.delete(`/leads/${deleteId}`); toast.success('Lead deleted.'); setDeleteId(null); fetchLeads(); }
    catch { toast.error('Failed to delete lead.'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-1 gap-2 max-w-xl">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leads..." className="input pl-9" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input w-44">
            <option value="">All Status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button onClick={openCreate} className="btn-primary shrink-0"><Plus size={16} /> Add Lead</button>
      </div>

      <div className="table-wrap card p-0">
        <table className="data-table">
          <thead><tr><th>Lead</th><th>Company</th><th>Status</th><th>Priority</th><th>Score</th><th>Est. Value</th><th>Follow-up</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {loading && Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={8}><div className="skeleton h-6 my-1" /></td></tr>)}
            {!loading && rows.length === 0 && <tr><td colSpan={8} className="text-center py-10 text-slate-400">No leads found.</td></tr>}
            {!loading && rows.map((l) => (
              <tr key={l.id}>
                <td className="font-medium">{l.lead_name}</td>
                <td>{l.company || '—'}</td>
                <td><StatusBadge value={l.status} /></td>
                <td><StatusBadge value={l.priority} /></td>
                <td><ScoreBadge score={l.lead_score} label="Lead score" /></td>
                <td>₹{Number(l.estimated_value).toLocaleString('en-IN')}</td>
                <td>{l.follow_up_date ? new Date(l.follow_up_date).toLocaleDateString() : '—'}</td>
                <td>
                  <div className="flex justify-end gap-1">
                    {l.status !== 'Converted' && (
                      <button onClick={() => handleConvert(l.id)} title="Convert to Client" className="p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-600"><ArrowRightCircle size={16} /></button>
                    )}
                    <button onClick={() => openEdit(l)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Pencil size={16} /></button>
                    <button onClick={() => setDeleteId(l.id)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-red-500"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Lead' : 'Add New Lead'}
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Lead'}</button></>}>
        <form className="grid grid-cols-2 gap-3" onSubmit={handleSave}>
          <div className="col-span-2"><label className="label">Lead Name *</label><input required className="input" value={form.lead_name} onChange={(e) => setForm({ ...form, lead_name: e.target.value })} /></div>
          <div><label className="label">Company</label><input className="input" value={form.company || ''} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div>
          <div><label className="label">Email</label><input className="input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">Source</label><input className="input" value={form.source || ''} onChange={(e) => setForm({ ...form, source: e.target.value })} /></div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </div>
          <div><label className="label">Estimated Value (₹)</label><input type="number" className="input" value={form.estimated_value} onChange={(e) => setForm({ ...form, estimated_value: e.target.value })} /></div>
          <div><label className="label">Follow-up Date</label><input type="date" className="input" value={form.follow_up_date || ''} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea rows={2} className="input" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="This will permanently delete this lead." />
    </div>
  );
}
