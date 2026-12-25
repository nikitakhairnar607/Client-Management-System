import { useEffect, useState, useCallback } from 'react';
import { Plus, MessageSquare, Send } from 'lucide-react';
import api from '../services/api';
import { StatusBadge } from '../components/Common';
import Modal from '../components/Modal';
import { useToast } from '../context/ToastContext';

const emptyForm = { client_id: '', subject: '', description: '', category: '', priority: 'medium', status: 'Open' };

export default function Tickets() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get('/tickets'); setRows(data.data); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchTickets();
    api.get('/clients', { params: { limit: 100 } }).then(({ data }) => setClients(data.data));
  }, [fetchTickets]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tickets', form);
      toast.success('Ticket created.');
      setModalOpen(false);
      setForm(emptyForm);
      fetchTickets();
    } catch { toast.error('Failed to create ticket.'); }
  };

  const openDetail = async (t) => {
    setDetailLoading(true);
    setDetail({ ...t, comments: [] });
    try {
      const { data } = await api.get(`/tickets/${t.id}`);
      setDetail(data.data);
    } catch { toast.error('Failed to load ticket.'); }
    finally { setDetailLoading(false); }
  };

  const updateStatus = async (t, status) => {
    try {
      await api.put(`/tickets/${t.id}`, { ...t, status });
      toast.success('Ticket status updated.');
      fetchTickets();
      if (detail?.id === t.id) setDetail({ ...detail, status });
    } catch { toast.error('Failed to update ticket.'); }
  };

  const postComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPosting(true);
    try {
      await api.post(`/tickets/${detail.id}/comments`, { comment: commentText });
      setCommentText('');
      const { data } = await api.get(`/tickets/${detail.id}`);
      setDetail(data.data);
    } catch { toast.error('Failed to post comment.'); }
    finally { setPosting(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setModalOpen(true)} className="btn-primary"><Plus size={16} /> New Ticket</button>
      </div>

      <div className="table-wrap card p-0">
        <table className="data-table">
          <thead><tr><th>Subject</th><th>Client</th><th>Category</th><th>Priority</th><th>Status</th><th className="text-right">Comments</th></tr></thead>
          <tbody>
            {loading && Array.from({ length: 3 }).map((_, i) => <tr key={i}><td colSpan={6}><div className="skeleton h-6 my-1" /></td></tr>)}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="text-center py-10 text-slate-400">No support tickets.</td></tr>}
            {!loading && rows.map((t) => (
              <tr key={t.id}>
                <td className="font-medium cursor-pointer hover:text-primary-600" onClick={() => openDetail(t)}>{t.subject}</td>
                <td>{t.client_name || '—'}</td>
                <td>{t.category || '—'}</td>
                <td><StatusBadge value={t.priority} /></td>
                <td>
                  <select value={t.status} onChange={(e) => updateStatus(t, e.target.value)} className="input !py-1 !text-xs w-32">
                    <option>Open</option><option>In Progress</option><option>Resolved</option><option>Closed</option>
                  </select>
                </td>
                <td className="text-right">
                  <button onClick={() => openDetail(t)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 inline-flex items-center gap-1 text-xs">
                    <MessageSquare size={15} /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Support Ticket"
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave}>Create Ticket</button></>}>
        <form className="grid grid-cols-2 gap-3" onSubmit={handleSave}>
          <div className="col-span-2">
            <label className="label">Client</label>
            <select className="input" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Select client...</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div className="col-span-2"><label className="label">Subject *</label><input required className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
          <div><label className="label">Category</label><input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <div>
            <label className="label">Priority</label>
            <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </div>
          <div className="col-span-2"><label className="label">Description</label><textarea rows={3} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.subject || 'Ticket'}>
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge value={detail.priority} />
              <StatusBadge value={detail.status} />
              {detail.category && <span className="text-xs text-slate-400">· {detail.category}</span>}
            </div>
            {detail.description && <p className="text-sm text-slate-600 dark:text-slate-300">{detail.description}</p>}

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <h4 className="text-sm font-semibold mb-2">Comments</h4>
              {detailLoading && <div className="skeleton h-16" />}
              <div className="space-y-2 max-h-56 overflow-y-auto mb-3">
                {!detailLoading && detail.comments?.length === 0 && <p className="text-sm text-slate-400">No comments yet. Be the first to respond.</p>}
                {detail.comments?.map((c) => (
                  <div key={c.id} className="bg-slate-50 dark:bg-slate-800 rounded-lg p-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium">{c.user_name || 'Unknown'}</span>
                      <span className="text-xs text-slate-400">{new Date(c.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">{c.comment}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={postComment} className="flex gap-2">
                <input className="input" placeholder="Write a comment..." value={commentText} onChange={(e) => setCommentText(e.target.value)} />
                <button className="btn-primary shrink-0" disabled={posting}><Send size={15} /></button>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
