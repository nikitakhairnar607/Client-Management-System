import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Printer, Download } from 'lucide-react';
import api from '../services/api';
import { StatusBadge, ScoreBadge } from '../components/Common';
import Avatar from '../components/Avatar';
import { useToast } from '../context/ToastContext';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'https://client-management-system-api.onrender.com/api').replace(/\/api\/?$/, '');

export default function ClientDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [client, setClient] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.get(`/clients/${id}`).then(({ data }) => setClient(data.data)).finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const addNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      await api.post(`/clients/${id}/notes`, { note: noteText });
      setNoteText('');
      toast.success('Note added.');
      load();
    } catch {
      toast.error('Failed to add note.');
    }
  };

  if (loading) return <div className="skeleton h-64" />;
  if (!client) return <p className="text-slate-500">Client not found.</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link to="/clients" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
          <ArrowLeft size={16} /> Back to Clients
        </Link>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="btn-secondary text-xs py-1.5"><Printer size={14} /> Print</button>
          <a href={`${API_ORIGIN}/api/clients/${id}/pdf`} target="_blank" rel="noreferrer" className="btn-secondary text-xs py-1.5"><Download size={14} /> Download PDF</a>
        </div>
      </div>

      <div className="card flex flex-wrap justify-between gap-4">
        <div className="flex items-center gap-3">
          <Avatar name={client.full_name} size="lg" className="print:hidden" />
          <div>
            <h2 className="text-xl font-bold">{client.full_name}</h2>
            <p className="text-slate-500 text-sm">{client.company_name}</p>
            <div className="flex gap-2 mt-2 items-center">
              <StatusBadge value={client.status} />
              <StatusBadge value={client.priority} />
              <ScoreBadge score={client.health_score} label="Client health" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
          <span className="text-slate-400">Email</span><span>{client.email || 'â€”'}</span>
          <span className="text-slate-400">Phone</span><span>{client.phone || 'â€”'}</span>
          <span className="text-slate-400">Industry</span><span>{client.industry || 'â€”'}</span>
          <span className="text-slate-400">Location</span><span>{[client.city, client.state, client.country].filter(Boolean).join(', ') || 'â€”'}</span>
          <span className="text-slate-400">Assigned To</span><span>{client.assigned_employee_name || 'â€”'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:hidden">
        <div className="card">
          <h3 className="font-semibold mb-3">Notes</h3>
          <form onSubmit={addNote} className="flex gap-2 mb-4">
            <input className="input" placeholder="Add a note..." value={noteText} onChange={(e) => setNoteText(e.target.value)} />
            <button className="btn-primary shrink-0"><Plus size={16} /></button>
          </form>
          <ul className="space-y-2 max-h-72 overflow-y-auto">
            {client.notes.map((n) => (
              <li key={n.id} className="text-sm bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                {n.note}
                <p className="text-xs text-slate-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
              </li>
            ))}
            {client.notes.length === 0 && <p className="text-sm text-slate-400">No notes yet.</p>}
          </ul>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-3">Communication History</h3>
          <ul className="space-y-2 max-h-72 overflow-y-auto">
            {client.communications.map((c) => (
              <li key={c.id} className="text-sm border-b border-slate-50 dark:border-slate-800 pb-2">
                <span className="font-medium">{c.type}</span> â€” {c.notes}
                <p className="text-xs text-slate-400 mt-0.5">{new Date(c.communication_date).toLocaleString()}</p>
              </li>
            ))}
            {client.communications.length === 0 && <p className="text-sm text-slate-400">No communication logged yet.</p>}
          </ul>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-3">Contacts</h3>
          <ul className="space-y-2">
            {client.contacts.map((c) => (
              <li key={c.id} className="text-sm flex justify-between border-b border-slate-50 dark:border-slate-800 pb-2">
                <span>{c.name} {c.is_primary ? <span className="text-xs text-primary-600">(Primary)</span> : ''}</span>
                <span className="text-slate-400">{c.email}</span>
              </li>
            ))}
            {client.contacts.length === 0 && <p className="text-sm text-slate-400">No contacts linked.</p>}
          </ul>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-3">Documents</h3>
          <ul className="space-y-2">
            {client.documents.map((d) => (
              <li key={d.id} className="text-sm flex justify-between border-b border-slate-50 dark:border-slate-800 pb-2">
                <a href={d.file_path} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline">{d.file_name}</a>
                <span className="text-slate-400">{d.category}</span>
              </li>
            ))}
            {client.documents.length === 0 && <p className="text-sm text-slate-400">No documents uploaded.</p>}
          </ul>
        </div>
      </div>
    </div>
  );
}

