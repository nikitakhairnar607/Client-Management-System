import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, CheckCircle } from 'lucide-react';
import api from '../services/api';
import { StatusBadge } from '../components/Common';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';

const emptyForm = { title: '', description: '', priority: 'medium', due_date: '', status: 'Pending' };

export default function Tasks() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tasks', { params: { status: statusFilter } });
      setRows(data.data);
    } finally { setLoading(false); }
  }, [statusFilter]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const openCreate = () => { setForm(emptyForm); setEditingId(null); setModalOpen(true); };
  const openEdit = (t) => { setForm({ ...emptyForm, ...t, due_date: t.due_date?.slice(0, 10) || '' }); setEditingId(t.id); setModalOpen(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) { await api.put(`/tasks/${editingId}`, form); toast.success('Task updated.'); }
      else { await api.post('/tasks', form); toast.success('Task created.'); }
      setModalOpen(false);
      fetchTasks();
    } catch { toast.error('Failed to save task.'); }
    finally { setSaving(false); }
  };

  const markComplete = async (t) => {
    try { await api.put(`/tasks/${t.id}`, { ...t, status: 'Completed' }); toast.success('Task marked complete.'); fetchTasks(); }
    catch { toast.error('Failed to update task.'); }
  };

  const handleDelete = async () => {
    try { await api.delete(`/tasks/${deleteId}`); toast.success('Task deleted.'); setDeleteId(null); fetchTasks(); }
    catch { toast.error('Failed to delete task.'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-44">
          <option value="">All Status</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Overdue">Overdue</option>
        </select>
        <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Add Task</button>
      </div>

      <div className="table-wrap card p-0">
        <table className="data-table">
          <thead><tr><th>Title</th><th>Assigned To</th><th>Priority</th><th>Due Date</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {loading && Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={6}><div className="skeleton h-6 my-1" /></td></tr>)}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="text-center py-10 text-slate-400">No tasks found.</td></tr>}
            {!loading && rows.map((t) => (
              <tr key={t.id}>
                <td className="font-medium">{t.title}</td>
                <td>{t.assigned_employee_name || '—'}</td>
                <td><StatusBadge value={t.priority} /></td>
                <td>{t.due_date ? new Date(t.due_date).toLocaleDateString() : '—'}</td>
                <td><StatusBadge value={t.status} /></td>
                <td>
                  <div className="flex justify-end gap-1">
                    {t.status !== 'Completed' && (
                      <button onClick={() => markComplete(t)} title="Mark Complete" className="p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-600"><CheckCircle size={16} /></button>
                    )}
                    <button onClick={() => openEdit(t)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Pencil size={16} /></button>
                    <button onClick={() => setDeleteId(t.id)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-red-500"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Task' : 'New Task'}
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Task'}</button></>}>
        <form className="grid grid-cols-2 gap-3" onSubmit={handleSave}>
          <div className="col-span-2"><label className="label">Title *</label><input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea rows={2} className="input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div>
            <label className="label">Priority</label>
            <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </div>
          <div><label className="label">Due Date</label><input type="date" className="input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
          <div className="col-span-2">
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Pending">Pending</option><option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option><option value="Overdue">Overdue</option>
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="This will permanently delete this task." />
    </div>
  );
}
