import { useEffect, useState, useCallback } from 'react';
import { Plus, IndianRupee } from 'lucide-react';
import api from '../services/api';
import Modal from '../components/Modal';
import { useToast } from '../context/ToastContext';

const STAGES = ['New Opportunity', 'Qualification', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const STAGE_COLORS = {
  'New Opportunity': 'border-sky-400', Qualification: 'border-indigo-400', Proposal: 'border-amber-400',
  Negotiation: 'border-orange-400', Won: 'border-emerald-400', Lost: 'border-red-400',
};
const emptyForm = { title: '', client_id: '', value: 0, probability: 50, expected_close_date: '', stage: 'New Opportunity', notes: '' };

function formatINR(n) { return `₹${Number(n || 0).toLocaleString('en-IN')}`; }

export default function Deals() {
  const toast = useToast();
  const [deals, setDeals] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [dragId, setDragId] = useState(null);

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/deals');
      setDeals(data.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchDeals();
    api.get('/clients', { params: { limit: 100 } }).then(({ data }) => setClients(data.data));
  }, [fetchDeals]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/deals', form);
      toast.success('Deal created.');
      setModalOpen(false);
      fetchDeals();
    } catch { toast.error('Failed to create deal.'); }
    finally { setSaving(false); }
  };

  const handleDrop = async (stage) => {
    if (!dragId) return;
    const deal = deals.find((d) => d.id === dragId);
    if (!deal || deal.stage === stage) return;
    setDeals((prev) => prev.map((d) => (d.id === dragId ? { ...d, stage } : d)));
    try {
      await api.patch(`/deals/${dragId}/stage`, { stage });
      toast.success(`Moved "${deal.title}" to ${stage}.`);
    } catch {
      toast.error('Failed to update stage.');
      fetchDeals();
    }
    setDragId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-slate-500">Drag a deal card between columns to update its stage.</p>
        <button onClick={() => { setForm(emptyForm); setModalOpen(true); }} className="btn-primary"><Plus size={16} /> New Deal</button>
      </div>

      {loading ? (
        <div className="grid grid-cols-6 gap-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-64" />)}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3 items-start">
          {STAGES.map((stage) => {
            const stageDeals = deals.filter((d) => d.stage === stage);
            const total = stageDeals.reduce((s, d) => s + Number(d.value), 0);
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(stage)}
                className={`bg-slate-100/70 dark:bg-slate-900/60 rounded-2xl p-3 min-h-[300px] border-t-4 ${STAGE_COLORS[stage]}`}
              >
                <div className="flex justify-between items-center mb-3 px-1">
                  <h4 className="font-semibold text-sm">{stage}</h4>
                  <span className="text-xs text-slate-400">{stageDeals.length}</span>
                </div>
                <p className="text-xs text-slate-400 px-1 mb-2">{formatINR(total)}</p>
                <div className="space-y-2">
                  {stageDeals.map((d) => (
                    <div
                      key={d.id}
                      draggable
                      onDragStart={() => setDragId(d.id)}
                      className="card p-3 cursor-grab active:cursor-grabbing hover:shadow-md"
                    >
                      <p className="font-medium text-sm truncate">{d.title}</p>
                      <p className="text-xs text-slate-400 truncate">{d.client_name || d.lead_name || 'Unassigned'}</p>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-sm font-semibold text-primary-600 flex items-center gap-0.5">
                          <IndianRupee size={12} />{Number(d.value).toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-slate-400">{d.probability}%</span>
                      </div>
                    </div>
                  ))}
                  {stageDeals.length === 0 && <p className="text-xs text-slate-400 text-center py-6">No deals</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Deal"
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Create Deal'}</button></>}>
        <form className="grid grid-cols-2 gap-3" onSubmit={handleSave}>
          <div className="col-span-2"><label className="label">Deal Title *</label><input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="col-span-2">
            <label className="label">Client</label>
            <select className="input" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Select client...</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div><label className="label">Value (₹)</label><input type="number" className="input" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
          <div><label className="label">Probability (%)</label><input type="number" max={100} min={0} className="input" value={form.probability} onChange={(e) => setForm({ ...form, probability: e.target.value })} /></div>
          <div><label className="label">Expected Close Date</label><input type="date" className="input" value={form.expected_close_date || ''} onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })} /></div>
          <div>
            <label className="label">Stage</label>
            <select className="input" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
              {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="col-span-2"><label className="label">Notes</label><textarea rows={2} className="input" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}
