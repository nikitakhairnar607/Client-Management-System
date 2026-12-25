import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, IndianRupee, FileDown, Printer } from 'lucide-react';
import api from '../services/api';
import { StatusBadge } from '../components/Common';
import Modal from '../components/Modal';
import { useToast } from '../context/ToastContext';

function formatINR(n) { return `₹${Number(n || 0).toLocaleString('en-IN')}`; }

export default function Invoices() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');

  const [form, setForm] = useState({
    client_id: '', issue_date: new Date().toISOString().slice(0, 10), due_date: '',
    tax_percent: 18, discount_percent: 0,
    items: [{ item_name: '', quantity: 1, unit_price: 0 }],
  });

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/invoices');
      setRows(data.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchInvoices();
    api.get('/clients', { params: { limit: 100 } }).then(({ data }) => setClients(data.data));
  }, [fetchInvoices]);

  const updateItem = (idx, field, value) => {
    const items = [...form.items];
    items[idx] = { ...items[idx], [field]: value };
    setForm({ ...form, items });
  };
  const addItem = () => setForm({ ...form, items: [...form.items, { item_name: '', quantity: 1, unit_price: 0 }] });
  const removeItem = (idx) => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });

  const subtotal = form.items.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.unit_price || 0), 0);
  const afterDiscount = subtotal - (subtotal * Number(form.discount_percent || 0)) / 100;
  const total = afterDiscount + (afterDiscount * Number(form.tax_percent || 0)) / 100;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.client_id) return toast.error('Please select a client.');
    setSaving(true);
    try {
      await api.post('/invoices', form);
      toast.success('Invoice created successfully.');
      setModalOpen(false);
      fetchInvoices();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to create invoice.'); }
    finally { setSaving(false); }
  };

  const fetchPdfBlobUrl = async (invoiceId) => {
    const res = await api.get(`/invoices/${invoiceId}/pdf`, { responseType: 'blob' });
    return URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
  };

  const handleDownloadPdf = async (inv) => {
    try {
      const url = await fetchPdfBlobUrl(inv.id);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${inv.invoice_number}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch { toast.error('Failed to generate PDF.'); }
  };

  const handlePrintPdf = async (inv) => {
    try {
      const url = await fetchPdfBlobUrl(inv.id);
      const win = window.open(url, '_blank');
      if (win) win.onload = () => win.print();
      else toast.error('Please allow pop-ups to print the invoice.');
    } catch { toast.error('Failed to generate PDF.'); }
  };

  const handleRecordPayment = async () => {
    if (!payAmount || Number(payAmount) <= 0) return toast.error('Enter a valid amount.');
    try {
      await api.post(`/invoices/${payModal.id}/payments`, { amount: payAmount, payment_method: payMethod, payment_date: new Date().toISOString().slice(0, 10) });
      toast.success('Payment recorded.');
      setPayModal(null);
      setPayAmount('');
      fetchInvoices();
    } catch { toast.error('Failed to record payment.'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setModalOpen(true)} className="btn-primary"><Plus size={16} /> Create Invoice</button>
      </div>

      <div className="table-wrap card p-0">
        <table className="data-table">
          <thead><tr><th>Invoice #</th><th>Client</th><th>Issue Date</th><th>Total</th><th>Paid</th><th>Pending</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {loading && Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={8}><div className="skeleton h-6 my-1" /></td></tr>)}
            {!loading && rows.length === 0 && <tr><td colSpan={8} className="text-center py-10 text-slate-400">No invoices yet.</td></tr>}
            {!loading && rows.map((inv) => (
              <tr key={inv.id}>
                <td className="font-medium">{inv.invoice_number}</td>
                <td>{inv.client_name}</td>
                <td>{new Date(inv.issue_date).toLocaleDateString()}</td>
                <td>{formatINR(inv.total_amount)}</td>
                <td className="text-emerald-600">{formatINR(inv.paid_amount)}</td>
                <td className="text-amber-600">{formatINR(inv.pending_amount)}</td>
                <td><StatusBadge value={inv.status} /></td>
                <td>
                  <div className="flex justify-end gap-1">
                    {Number(inv.pending_amount) > 0 && (
                      <button onClick={() => setPayModal(inv)} title="Record Payment" className="p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-600"><IndianRupee size={16} /></button>
                    )}
                    <button onClick={() => handleDownloadPdf(inv)} title="Download PDF" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><FileDown size={16} /></button>
                    <button onClick={() => handlePrintPdf(inv)} title="Print" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><Printer size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Invoice"
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create Invoice'}</button></>}>
        <form className="space-y-3" onSubmit={handleCreate}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Client *</label>
              <select required className="input" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
                <option value="">Select client...</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
            </div>
            <div><label className="label">Due Date</label><input type="date" className="input" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
          </div>

          <div>
            <label className="label">Line Items</label>
            <div className="space-y-2">
              {form.items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input placeholder="Item name" className="input col-span-5" value={it.item_name} onChange={(e) => updateItem(idx, 'item_name', e.target.value)} />
                  <input type="number" placeholder="Qty" className="input col-span-2" value={it.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} />
                  <input type="number" placeholder="Unit Price" className="input col-span-3" value={it.unit_price} onChange={(e) => updateItem(idx, 'unit_price', e.target.value)} />
                  <span className="col-span-1 text-xs text-slate-500 truncate">{formatINR(it.quantity * it.unit_price)}</span>
                  <button type="button" onClick={() => removeItem(idx)} className="col-span-1 text-red-500"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addItem} className="text-xs text-primary-600 mt-2 hover:underline">+ Add another item</button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Tax (%)</label><input type="number" className="input" value={form.tax_percent} onChange={(e) => setForm({ ...form, tax_percent: e.target.value })} /></div>
            <div><label className="label">Discount (%)</label><input type="number" className="input" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} /></div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 text-sm space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
            <div className="flex justify-between"><span>After Discount</span><span>{formatINR(afterDiscount)}</span></div>
            <div className="flex justify-between font-semibold text-base"><span>Total</span><span>{formatINR(total)}</span></div>
          </div>
        </form>
      </Modal>

      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={`Record Payment — ${payModal?.invoice_number}`}
        footer={<><button className="btn-secondary" onClick={() => setPayModal(null)}>Cancel</button><button className="btn-primary" onClick={handleRecordPayment}>Record Payment</button></>}>
        {payModal && (
          <div className="space-y-3">
            <p className="text-sm text-slate-500">Pending amount: <strong>{formatINR(payModal.pending_amount)}</strong></p>
            <div><label className="label">Amount (₹)</label><input type="number" className="input" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} /></div>
            <div>
              <label className="label">Payment Method</label>
              <select className="input" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                <option>Cash</option><option>UPI</option><option>Bank Transfer</option><option>Card</option><option>Other</option>
              </select>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
