import { useEffect, useState, useCallback, useMemo } from 'react';
import { Plus, MapPin, Video, XCircle, CalendarDays, List } from 'lucide-react';
import api from '../services/api';
import { StatusBadge } from '../components/Common';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';

const emptyForm = {
  title: '', client_id: '', lead_id: '', meeting_date: '', location: '',
  meeting_type: 'In-Person', agenda: '', notes: '',
};

function groupByDate(meetings) {
  const groups = {};
  meetings.forEach((m) => {
    const key = new Date(m.meeting_date).toDateString();
    if (!groups[key]) groups[key] = [];
    groups[key].push(m);
  });
  return Object.entries(groups).sort((a, b) => new Date(a[0]) - new Date(b[0]));
}

export default function Meetings() {
  const toast = useToast();
  const [meetings, setMeetings] = useState([]);
  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list'); // list | calendar
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [cancelId, setCancelId] = useState(null);
  const [month, setMonth] = useState(new Date());

  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get('/meetings'); setMeetings(data.data); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchMeetings();
    api.get('/clients', { params: { limit: 100 } }).then(({ data }) => setClients(data.data));
    api.get('/leads', { params: { limit: 100 } }).then(({ data }) => setLeads(data.data));
  }, [fetchMeetings]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title || !form.meeting_date) return toast.error('Title and date/time are required.');
    setSaving(true);
    try {
      await api.post('/meetings', form);
      toast.success('Meeting scheduled.');
      setModalOpen(false);
      setForm(emptyForm);
      fetchMeetings();
    } catch { toast.error('Failed to schedule meeting.'); }
    finally { setSaving(false); }
  };

  const handleCancel = async () => {
    try { await api.patch(`/meetings/${cancelId}/cancel`); toast.success('Meeting cancelled.'); setCancelId(null); fetchMeetings(); }
    catch { toast.error('Failed to cancel meeting.'); }
  };

  const grouped = useMemo(() => groupByDate(meetings), [meetings]);

  // Calendar grid for the selected month
  const calendarDays = useMemo(() => {
    const year = month.getFullYear();
    const m = month.getMonth();
    const firstDay = new Date(year, m, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, m, d));
    return cells;
  }, [month]);

  const meetingsOnDay = (day) => day && meetings.filter((m) => new Date(m.meeting_date).toDateString() === day.toDateString());

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div className="flex gap-2">
          <button onClick={() => setView('list')} className={`btn-secondary ${view === 'list' ? '!bg-primary-600 !text-white !border-primary-600' : ''}`}><List size={15} /> List</button>
          <button onClick={() => setView('calendar')} className={`btn-secondary ${view === 'calendar' ? '!bg-primary-600 !text-white !border-primary-600' : ''}`}><CalendarDays size={15} /> Calendar</button>
        </div>
        <button onClick={() => { setForm(emptyForm); setModalOpen(true); }} className="btn-primary"><Plus size={16} /> Schedule Meeting</button>
      </div>

      {loading && <div className="skeleton h-64" />}

      {!loading && view === 'list' && (
        <div className="space-y-4">
          {grouped.length === 0 && <div className="card text-center py-10 text-slate-400">No meetings scheduled yet.</div>}
          {grouped.map(([date, items]) => (
            <div key={date} className="card">
              <h4 className="font-semibold text-sm text-primary-600 mb-3">{date}</h4>
              <div className="space-y-2">
                {items.map((m) => (
                  <div key={m.id} className="flex items-start justify-between border-b border-slate-50 dark:border-slate-800 last:border-0 pb-2">
                    <div>
                      <p className="font-medium text-sm">{m.title}</p>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        {m.meeting_type === 'Video Call' ? <Video size={12} /> : <MapPin size={12} />}
                        {m.location || m.meeting_type} · {new Date(m.meeting_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      {(m.client_name || m.lead_name) && <p className="text-xs text-slate-400 mt-0.5">With: {m.client_name || m.lead_name}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={m.status} />
                      {m.status === 'Scheduled' && (
                        <button onClick={() => setCancelId(m.id)} title="Cancel" className="text-red-500 hover:text-red-700"><XCircle size={16} /></button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && view === 'calendar' && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <button className="btn-secondary px-3 py-1.5" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹ Prev</button>
            <h4 className="font-semibold">{month.toLocaleString('default', { month: 'long', year: 'numeric' })}</h4>
            <button className="btn-secondary px-3 py-1.5" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>Next ›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-xs text-center text-slate-400 mb-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, i) => {
              const dayMeetings = meetingsOnDay(day) || [];
              const isToday = day && day.toDateString() === new Date().toDateString();
              return (
                <div key={i} className={`min-h-[80px] rounded-lg border border-slate-100 dark:border-slate-800 p-1.5 ${isToday ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-300' : ''}`}>
                  {day && <p className="text-xs text-slate-400 mb-1">{day.getDate()}</p>}
                  {dayMeetings.slice(0, 2).map((m) => (
                    <div key={m.id} className="text-[10px] bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 rounded px-1 py-0.5 mb-0.5 truncate">{m.title}</div>
                  ))}
                  {dayMeetings.length > 2 && <p className="text-[10px] text-slate-400">+{dayMeetings.length - 2} more</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Meeting"
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Schedule'}</button></>}>
        <form className="grid grid-cols-2 gap-3" onSubmit={handleSave}>
          <div className="col-span-2"><label className="label">Title *</label><input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div>
            <label className="label">Client</label>
            <select className="input" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value, lead_id: '' })}>
              <option value="">None</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Lead</label>
            <select className="input" value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value, client_id: '' })}>
              <option value="">None</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.lead_name}</option>)}
            </select>
          </div>
          <div className="col-span-2"><label className="label">Date & Time *</label><input required type="datetime-local" className="input" value={form.meeting_date} onChange={(e) => setForm({ ...form, meeting_date: e.target.value })} /></div>
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.meeting_type} onChange={(e) => setForm({ ...form, meeting_type: e.target.value })}>
              <option>In-Person</option><option>Video Call</option><option>Phone Call</option>
            </select>
          </div>
          <div><label className="label">Location / Link</label><input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <div className="col-span-2"><label className="label">Agenda</label><textarea rows={2} className="input" value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} /></div>
        </form>
      </Modal>

      <ConfirmDialog open={!!cancelId} onClose={() => setCancelId(null)} onConfirm={handleCancel} title="Cancel this meeting?" message="The meeting will be marked as cancelled." />
    </div>
  );
}
