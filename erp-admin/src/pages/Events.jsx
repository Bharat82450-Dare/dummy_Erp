import { useEffect, useState } from 'react';
import { fetchEvents, createEvent, updateEvent, deleteEvent } from '../services/api';

const BRANCHES = ['CE', 'EXTC', 'CIVIL', 'MECH'];
const BLANK = { name: '', description: '', date: '', time: '', venue: '', targetBranch: '' };

function EventModal({ initial, onClose, onSave }) {
  const [form, setForm] = useState(initial || BLANK);
  const [saving, setSaving] = useState(false);

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function handleSave() {
    if (!form.name || !form.date || !form.venue) return;
    setSaving(true);
    try {
      await onSave({
        name: form.name,
        description: form.description,
        date: form.date,
        time: form.time,
        venue: form.venue,
        targetBranch: form.targetBranch || null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h3 className="text-lg font-semibold mb-4">{initial?.id ? 'Edit Event' : 'New Event'}</h3>
        <div className="space-y-3">
          {[
            ['Name *', 'name', 'text'], ['Description', 'description', 'text'],
            ['Date *', 'date', 'date'], ['Time', 'time', 'time'], ['Venue *', 'venue', 'text'],
          ].map(([label, key, type]) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input type={type} value={form[key] || ''} onChange={(e) => set(key, e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Target Branch (blank = all)</label>
            <select value={form.targetBranch || ''} onChange={(e) => set('targetBranch', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">All Branches</option>
              {BRANCHES.map((b) => <option key={b}>{b}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-3 mt-5 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetchEvents();
      setEvents(res.data.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleDelete(id) {
    if (!confirm('Delete this event?')) return;
    await deleteEvent(id);
    setEvents((e) => e.filter((x) => x.id !== id));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Events</h1>
        <button onClick={() => setModal('new')}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
          + New Event
        </button>
      </div>

      <div className="grid gap-4">
        {loading && <div className="py-12 text-center text-gray-400">Loading…</div>}
        {!loading && events.length === 0 && <div className="py-12 text-center text-gray-400">No upcoming events.</div>}
        {events.map((ev) => (
          <div key={ev.id} className="bg-white rounded-xl shadow-sm p-5 flex gap-4 items-start">
            <div className="bg-blue-600 text-white rounded-lg p-3 text-center min-w-[56px]">
              <p className="text-xs font-medium">{ev.date ? new Date(ev.date).toLocaleString('en', { month: 'short' }) : ''}</p>
              <p className="text-xl font-bold leading-none">{ev.date ? new Date(ev.date).getDate() : ''}</p>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-800">{ev.name}</p>
              <p className="text-sm text-gray-500 mt-0.5">{ev.venue}{ev.time ? ` · ${ev.time}` : ''}</p>
              {ev.description && <p className="text-sm text-gray-600 mt-1 line-clamp-2">{ev.description}</p>}
              {ev.targetBranch && (
                <span className="mt-1.5 inline-block text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">{ev.targetBranch}</span>
              )}
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => setModal(ev)} className="text-xs text-blue-600 hover:underline">Edit</button>
              <button onClick={() => handleDelete(ev.id)} className="text-xs text-red-500 hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>

      {modal === 'new' && (
        <EventModal onClose={() => setModal(null)} onSave={async (data) => { await createEvent(data); load(); }} />
      )}
      {modal && modal !== 'new' && (
        <EventModal initial={modal} onClose={() => setModal(null)}
          onSave={async (data) => { await updateEvent(modal.id, data); load(); }} />
      )}
    </div>
  );
}
