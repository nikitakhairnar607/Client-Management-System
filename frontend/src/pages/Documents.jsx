import { useEffect, useState, useCallback, useRef } from 'react';
import { Upload, Download, Trash2, FileText, Image as ImageIcon, File, UploadCloud } from 'lucide-react';
import api from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'https://client-management-system-api.onrender.com/api').replace(/\/api\/?$/, '');

function iconFor(type) {
  if (!type) return <File size={18} />;
  const t = type.toLowerCase();
  if (['.jpg', '.jpeg', '.png'].includes(t)) return <ImageIcon size={18} className="text-sky-500" />;
  return <FileText size={18} className="text-primary-500" />;
}

export default function Documents() {
  const toast = useToast();
  const fileInput = useRef(null);
  const [docs, setDocs] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({ client_id: '', category: 'General', file: null });
  const [dragActive, setDragActive] = useState(false);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get('/documents'); setDocs(data.data); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchDocs();
    api.get('/clients', { params: { limit: 100 } }).then(({ data }) => setClients(data.data));
  }, [fetchDocs]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!form.file) return toast.error('Please choose a file.');
    const fd = new FormData();
    fd.append('file', form.file);
    if (form.client_id) fd.append('client_id', form.client_id);
    fd.append('category', form.category);
    setUploading(true);
    try {
      await api.post('/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Document uploaded.');
      setModalOpen(false);
      setForm({ client_id: '', category: 'General', file: null });
      fetchDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed. Check file type (PDF, DOCX, XLSX, JPG, PNG) and size (max 10MB).');
    } finally { setUploading(false); }
  };

  const handleDelete = async () => {
    try { await api.delete(`/documents/${deleteId}`); toast.success('Document deleted.'); setDeleteId(null); fetchDocs(); }
    catch { toast.error('Failed to delete document.'); }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setForm((f) => ({ ...f, file }));
      setModalOpen(true);
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => setModalOpen(true)}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 flex flex-col items-center justify-center text-center transition-colors
          ${dragActive
            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
            : 'border-slate-200 dark:border-slate-700 hover:border-primary-300 bg-white dark:bg-slate-900'}`}
      >
        <UploadCloud size={32} className={dragActive ? 'text-primary-500' : 'text-slate-400'} />
        <p className="mt-2 text-sm font-medium">Drag & drop a file here, or click to browse</p>
        <p className="text-xs text-slate-400 mt-1">PDF, DOCX, XLSX, JPG, or PNG â€” max 10MB.</p>
      </div>

      <div className="flex justify-end">
        <button onClick={() => setModalOpen(true)} className="btn-primary"><Upload size={16} /> Upload Document</button>
      </div>

      <div className="table-wrap card p-0">
        <table className="data-table">
          <thead><tr><th>File</th><th>Category</th><th>Linked Client</th><th>Uploaded</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {loading && Array.from({ length: 3 }).map((_, i) => <tr key={i}><td colSpan={5}><div className="skeleton h-6 my-1" /></td></tr>)}
            {!loading && docs.length === 0 && (
              <tr><td colSpan={5} className="text-center py-10 text-slate-400">No documents uploaded yet. Allowed: PDF, DOCX, XLSX, JPG, PNG (max 10MB).</td></tr>
            )}
            {!loading && docs.map((d) => {
              const client = clients.find((c) => c.id === d.client_id);
              return (
                <tr key={d.id}>
                  <td className="flex items-center gap-2 font-medium">{iconFor(d.file_type)} {d.file_name}</td>
                  <td>{d.category || 'â€”'}</td>
                  <td>{client?.full_name || 'â€”'}</td>
                  <td>{new Date(d.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <a href={`${API_ORIGIN}${d.file_path}`} target="_blank" rel="noreferrer" title="Download" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Download size={16} /></a>
                      <button onClick={() => setDeleteId(d.id)} title="Delete" className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-red-500"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Upload Document"
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleUpload} disabled={uploading}>{uploading ? 'Uploading...' : 'Upload'}</button></>}>
        <form className="space-y-3" onSubmit={handleUpload}>
          <div>
            <label className="label">File *</label>
            <input
              ref={fileInput} type="file" className="input"
              accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png"
              onChange={(e) => setForm({ ...form, file: e.target.files[0] })}
            />
            {form.file && <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">Selected: {form.file.name}</p>}
            <p className="text-xs text-slate-400 mt-1">PDF, DOCX, XLSX, JPG, or PNG â€” max 10MB.</p>
          </div>
          <div>
            <label className="label">Link to Client (optional)</label>
            <select className="input" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">None</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option>General</option><option>Contract</option><option>Invoice</option><option>ID Proof</option><option>Other</option>
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} message="This will permanently delete the file from the server." />
    </div>
  );
}

