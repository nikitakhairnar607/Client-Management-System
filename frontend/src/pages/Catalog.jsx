import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../services/api';
import { StatusBadge } from '../components/Common';
import Modal from '../components/Modal';
import { useToast } from '../context/ToastContext';

function formatINR(n) { return `₹${Number(n || 0).toLocaleString('en-IN')}`; }

export default function Catalog() {
  const toast = useToast();
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [services, setServices] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', category: '', description: '', price: 0, status: 'active' });

  const load = () => {
    api.get('/catalog/products').then(({ data }) => setProducts(data.data));
    api.get('/catalog/services').then(({ data }) => setServices(data.data));
  };
  useEffect(load, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/catalog/${tab}`, form);
      toast.success(`${tab === 'products' ? 'Product' : 'Service'} added.`);
      setModalOpen(false);
      setForm({ name: '', category: '', description: '', price: 0, status: 'active' });
      load();
    } catch { toast.error('Failed to save.'); }
  };

  const handleDelete = async (id) => {
    try { await api.delete(`/catalog/${tab}/${id}`); toast.success('Deleted.'); load(); }
    catch { toast.error('Failed to delete.'); }
  };

  const rows = tab === 'products' ? products : services;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <button onClick={() => setTab('products')} className={`btn-secondary ${tab === 'products' ? '!bg-primary-600 !text-white !border-primary-600' : ''}`}>Products</button>
          <button onClick={() => setTab('services')} className={`btn-secondary ${tab === 'services' ? '!bg-primary-600 !text-white !border-primary-600' : ''}`}>Services</button>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary"><Plus size={16} /> Add {tab === 'products' ? 'Product' : 'Service'}</button>
      </div>

      <div className="table-wrap card p-0">
        <table className="data-table">
          <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="text-center py-10 text-slate-400">No {tab} yet.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-medium">{r.name}</td>
                <td>{r.category || '—'}</td>
                <td>{formatINR(r.price)}</td>
                <td><StatusBadge value={r.status} /></td>
                <td className="text-right"><button onClick={() => handleDelete(r.id)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-red-500"><Trash2 size={16} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`Add ${tab === 'products' ? 'Product' : 'Service'}`}
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave}>Save</button></>}>
        <form className="grid grid-cols-2 gap-3" onSubmit={handleSave}>
          <div className="col-span-2"><label className="label">Name *</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Category</label><input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <div><label className="label">Price (₹)</label><input type="number" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}
