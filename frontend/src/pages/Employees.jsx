import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import { StatusBadge } from '../components/Common';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

const emptyForm = { name: '', email: '', password: '', phone: '', role_id: 3, designation: '', department: '' };

export default function Employees() {
  const toast = useToast();
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get('/employees'); setRows(data.data); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/employees', form);
      toast.success('Employee added successfully.');
      setModalOpen(false);
      setForm(emptyForm);
      fetchEmployees();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add employee.'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await api.delete(`/employees/${deleteId}`); toast.success('Employee removed.'); setDeleteId(null); fetchEmployees(); }
    catch { toast.error('Failed to remove employee.'); }
  };

  const toggleStatus = async (emp) => {
    const nextStatus = emp.status === 'active' ? 'inactive' : 'active';
    try {
      await api.patch(`/employees/${emp.id}/status`, { status: nextStatus });
      toast.success(`${emp.name} ${nextStatus === 'active' ? 'activated' : 'deactivated'}.`);
      fetchEmployees();
    } catch { toast.error('Failed to update status.'); }
  };

  const isAdmin = user?.role_name === 'Admin' || user?.role_name === 'Manager';

  return (
    <div className="space-y-4">
      {isAdmin && (
        <div className="flex justify-end">
          <button onClick={() => setModalOpen(true)} className="btn-primary"><Plus size={16} /> Add Employee</button>
        </div>
      )}

      <div className="table-wrap card p-0">
        <table className="data-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Designation</th><th>Department</th><th>Status</th>{isAdmin && <th className="text-right">Actions</th>}</tr></thead>
          <tbody>
            {loading && Array.from({ length: 3 }).map((_, i) => <tr key={i}><td colSpan={7}><div className="skeleton h-6 my-1" /></td></tr>)}
            {!loading && rows.map((e) => (
              <tr key={e.id}>
                <td className="font-medium">{e.name}</td>
                <td>{e.email}</td>
                <td>{e.role_name}</td>
                <td>{e.designation || '—'}</td>
                <td>{e.department || '—'}</td>
                <td>
                  {isAdmin ? (
                    <button
                      onClick={() => toggleStatus(e)}
                      title={e.status === 'active' ? 'Click to deactivate' : 'Click to activate'}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${e.status === 'active' ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${e.status === 'active' ? 'translate-x-4.5' : 'translate-x-1'}`} style={{ transform: e.status === 'active' ? 'translateX(18px)' : 'translateX(2px)' }} />
                    </button>
                  ) : (
                    <StatusBadge value={e.status} />
                  )}
                </td>
                {isAdmin && (
                  <td className="text-right">
                    <button onClick={() => setDeleteId(e.id)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-red-500"><Trash2 size={16} /></button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Employee"
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Add Employee'}</button></>}>
        <form className="grid grid-cols-2 gap-3" onSubmit={handleSave}>
          <div><label className="label">Full Name *</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Email *</label><input required type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Password *</label><input required type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })}>
              <option value={1}>Admin</option><option value={2}>Manager</option><option value={3}>Sales Executive</option><option value={4}>Support Staff</option>
            </select>
          </div>
          <div><label className="label">Designation</label><input className="input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></div>
          <div className="col-span-2"><label className="label">Department</label><input className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="This will remove the employee's account and login access." />
    </div>
  );
}
