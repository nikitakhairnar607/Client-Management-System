import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Eye, MessageCircle, Download, FileDown, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { StatusBadge, ScoreBadge } from '../components/Common';
import Avatar from '../components/Avatar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { exportToCSV } from '../utils/exportUtils';

const emptyForm = {
  full_name: '', company_name: '', email: '', phone: '', industry: '',
  client_type: 'Business', city: '', state: '', country: 'India',
  source: '', status: 'active', priority: 'medium', notes: '',
  date_of_birth: '', anniversary_date: '',
};

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'https://client-management-system-api.onrender.com/api').replace(/\/api\/?$/, '');

// wa.me deep link for one-click WhatsApp chat â€” strips everything but
// digits and assumes an Indian mobile number (adds the 91 country code)
// when the stored number doesn't already include one.
function whatsappLink(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const withCountryCode = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${withCountryCode}`;
}

export default function Clients() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(new Set());

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  // Duplicate-detection warning modal â€” populated when the backend's
  // check-duplicate / create-time 409 finds a matching email or phone.
  const [duplicateInfo, setDuplicateInfo] = useState(null);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/clients', { params: { search, status, page, limit: 8 } });
      setRows(data.data);
      setPagination(data.pagination);
      setSelected(new Set());
    } catch {
      toast.error('Failed to load clients.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, page]);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  const openCreate = () => { setForm(emptyForm); setEditingId(null); setModalOpen(true); };
  const openEdit = (c) => {
    setForm({
      ...emptyForm, ...c,
      date_of_birth: c.date_of_birth?.slice(0, 10) || '',
      anniversary_date: c.anniversary_date?.slice(0, 10) || '',
    });
    setEditingId(c.id);
    setModalOpen(true);
  };

  const saveClient = async (payload) => {
    if (editingId) {
      await api.put(`/clients/${editingId}`, payload);
      toast.success('Client updated successfully.');
    } else {
      await api.post('/clients', payload);
      toast.success('Client created successfully.');
    }
    setModalOpen(false);
    setDuplicateInfo(null);
    fetchClients();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveClient(form);
    } catch (err) {
      if (err.response?.status === 409 && err.response.data?.duplicate) {
        // Don't close the form â€” show the duplicate warning with a "create
        // anyway" escape hatch (force: true bypasses the backend's check).
        setDuplicateInfo(err.response.data.duplicate);
      } else {
        toast.error(err.response?.data?.message || 'Failed to save client.');
      }
    } finally {
      setSaving(false);
    }
  };

  const forceCreate = async () => {
    setSaving(true);
    try {
      await saveClient({ ...form, force: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save client.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/clients/${deleteId}`);
      toast.success('Client deleted.');
      setDeleteId(null);
      fetchClients();
    } catch {
      toast.error('Failed to delete client.');
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelect = (id) => {
    setSelected((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelected((s) => (s.size === rows.length ? new Set() : new Set(rows.map((r) => r.id))));
  };

  const handleBulkDelete = async () => {
    setDeleting(true);
    try {
      await api.post('/clients/bulk-delete', { ids: [...selected] });
      toast.success(`${selected.size} client(s) deleted.`);
      setBulkDeleteOpen(false);
      fetchClients();
    } catch {
      toast.error('Bulk delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkExport = () => {
    const chosen = rows.filter((r) => selected.has(r.id));
    exportToCSV(chosen.map((c) => ({
      Name: c.full_name, Company: c.company_name, Email: c.email, Phone: c.phone,
      Status: c.status, Priority: c.priority, HealthScore: c.health_score,
      AssignedTo: c.assigned_employee_name,
    })), 'clients-export');
    toast.success(`Exported ${chosen.length} client(s) to CSV.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-1 gap-2 max-w-xl">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              placeholder="Search by name, company, email or phone..."
              className="input pl-9"
            />
          </div>
          <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="input w-40">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <button onClick={openCreate} className="btn-primary shrink-0">
          <Plus size={16} /> Add Client
        </button>
      </div>

      {selected.size > 0 && (
        <div className="flex items-center justify-between bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-xl px-4 py-2.5">
          <span className="text-sm font-medium text-primary-700 dark:text-primary-300">{selected.size} client(s) selected</span>
          <div className="flex gap-2">
            <button onClick={handleBulkExport} className="btn-secondary py-1.5 text-xs"><FileDown size={14} /> Export Selected</button>
            <button onClick={() => setBulkDeleteOpen(true)} className="btn-danger py-1.5 text-xs"><Trash2 size={14} /> Delete Selected</button>
          </div>
        </div>
      )}

      <div className="table-wrap card p-0">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-10"><input type="checkbox" checked={rows.length > 0 && selected.size === rows.length} onChange={toggleSelectAll} /></th>
              <th>Name</th><th>Company</th><th>Email</th><th>Phone</th>
              <th>Status</th><th>Priority</th><th>Health</th><th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}><td colSpan={9}><div className="skeleton h-6 my-1" /></td></tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={9} className="text-center py-10 text-slate-400">No clients found. Try adjusting your search or add a new client.</td></tr>
            )}
            {!loading && rows.map((c) => {
              const wa = whatsappLink(c.phone);
              return (
                <tr key={c.id} className={selected.has(c.id) ? 'bg-primary-50/40 dark:bg-primary-900/10' : ''}>
                  <td><input type="checkbox" checked={selected.has(c.id)} onChange={() => toggleSelect(c.id)} /></td>
                  <td className="font-medium">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={c.full_name} />
                      <span>{c.full_name}</span>
                    </div>
                  </td>
                  <td>{c.company_name || 'â€”'}</td>
                  <td>{c.email || 'â€”'}</td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      {c.phone || 'â€”'}
                      {wa && (
                        <a href={wa} target="_blank" rel="noreferrer" title="Chat on WhatsApp" className="text-emerald-500 hover:text-emerald-600">
                          <MessageCircle size={14} />
                        </a>
                      )}
                    </div>
                  </td>
                  <td><StatusBadge value={c.status} /></td>
                  <td><StatusBadge value={c.priority} /></td>
                  <td><ScoreBadge score={c.health_score} label="Client health" /></td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <Link to={`/clients/${c.id}`} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Eye size={16} /></Link>
                      <a href={`${API_ORIGIN}/api/clients/${c.id}/pdf`} target="_blank" rel="noreferrer" title="Download PDF profile" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Download size={16} /></a>
                      <button onClick={() => openEdit(c)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Pencil size={16} /></button>
                      <button onClick={() => setDeleteId(c.id)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-red-500"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex justify-between items-center text-sm text-slate-500">
          <span>Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
          <div className="flex gap-1">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary px-3 py-1.5 disabled:opacity-40">Prev</button>
            <button disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary px-3 py-1.5 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setDuplicateInfo(null); }}
        title={editingId ? 'Edit Client' : 'Add New Client'}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Client'}</button>
          </>
        }
      >
        {duplicateInfo && (
          <div className="mb-4 flex gap-3 items-start bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl p-3.5">
            <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={20} />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Possible duplicate client</p>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                "{duplicateInfo.full_name}" already has this email or phone ({duplicateInfo.phone}).
              </p>
              <button type="button" onClick={forceCreate} disabled={saving} className="text-xs font-semibold text-amber-800 dark:text-amber-300 underline mt-1.5">
                Create anyway
              </button>
            </div>
          </div>
        )}
        <form className="grid grid-cols-2 gap-3" onSubmit={handleSave}>
          <div className="col-span-2">
            <label className="label">Full Name *</label>
            <input required className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div><label className="label">Company Name</label><input className="input" value={form.company_name || ''} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></div>
          <div><label className="label">Email</label><input type="email" className="input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">Industry</label><input className="input" value={form.industry || ''} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></div>
          <div><label className="label">City</label><input className="input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><label className="label">State</label><input className="input" value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option><option value="inactive">Inactive</option><option value="archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </div>
          <div><label className="label">Source</label><input className="input" value={form.source || ''} onChange={(e) => setForm({ ...form, source: e.target.value })} /></div>
          <div><label className="label">Date of Birth</label><input type="date" className="input" value={form.date_of_birth || ''} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} /></div>
          <div><label className="label">Anniversary Date</label><input type="date" className="input" value={form.anniversary_date || ''} onChange={(e) => setForm({ ...form, anniversary_date: e.target.value })} /></div>
          <div className="col-span-2"><label className="label">Notes</label><textarea rows={2} className="input" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message="This will permanently delete the client and all linked notes/documents. This action cannot be undone."
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        loading={deleting}
        title={`Delete ${selected.size} client(s)?`}
        message="This will permanently delete all selected clients and their linked notes/documents. This action cannot be undone."
      />
    </div>
  );
}

