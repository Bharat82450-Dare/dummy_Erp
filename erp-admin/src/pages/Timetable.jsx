import { useState } from 'react';
import { fetchTimetableWeek, updateTimetable } from '../services/api';

const BRANCHES = ['CE', 'EXTC', 'CIVIL', 'MECH'];
const DIVISIONS = ['D1','D2','D3','D4','A1','A2','A3','A4','B1','B2','B3','B4','C1','C2','C3','C4'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TYPES = ['lecture', 'lab', 'tutorial'];

function SlotModal({ slot, docId, onClose, onSave }) {
  const [form, setForm] = useState({ ...slot });
  const [saving, setSaving] = useState(false);

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h3 className="text-lg font-semibold mb-4">Edit Slot</h3>
        <div className="space-y-3">
          {[
            ['Time', 'time', 'text', '09:00'],
            ['Subject', 'subject', 'text', 'DBMS'],
            ['Faculty', 'faculty', 'text', 'Prof. Sharma'],
            ['Room', 'room', 'text', 'A101'],
          ].map(([label, key, type, ph]) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input
                type={type}
                value={form[key] || ''}
                onChange={(e) => set(key, e.target.value)}
                placeholder={ph}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <select
              value={form.type || 'lecture'}
              onChange={(e) => set('type', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-3 mt-5 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">Cancel</button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Timetable() {
  const [branch, setBranch] = useState('CE');
  const [division, setDivision] = useState('D1');
  const [week, setWeek] = useState(null);
  const [activeDay, setActiveDay] = useState('Monday');
  const [loading, setLoading] = useState(false);
  const [editSlot, setEditSlot] = useState(null);
  const [editSlotIndex, setEditSlotIndex] = useState(null);
  const [editDocId, setEditDocId] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetchTimetableWeek({ branch, division });
      setWeek(res.data.data);
    } catch {
      setWeek({});
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveSlot(updatedSlot) {
    const dayData = week[activeDay];
    const slots = [...(dayData?.slots || [])];
    slots[editSlotIndex] = updatedSlot;
    await updateTimetable(editDocId, { slots });
    setWeek((w) => ({
      ...w,
      [activeDay]: { ...dayData, slots },
    }));
  }

  const dayData = week?.[activeDay];
  const slots = dayData?.slots || [];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Timetable</h1>

      {/* Selector */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-5 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Branch</label>
          <select value={branch} onChange={(e) => setBranch(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            {BRANCHES.map((b) => <option key={b}>{b}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Division</label>
          <select value={division} onChange={(e) => setDivision(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            {DIVISIONS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <button onClick={load}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-sm transition-colors">
          Load
        </button>
      </div>

      {loading && <div className="py-12 text-center text-gray-400">Loading…</div>}

      {week && !loading && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {/* Day tabs */}
          <div className="flex border-b border-gray-200 overflow-x-auto">
            {DAYS.map((day) => (
              <button key={day}
                onClick={() => setActiveDay(day)}
                className={`px-5 py-3 text-sm font-medium shrink-0 transition-colors ${
                  activeDay === day
                    ? 'border-b-2 border-blue-600 text-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}>
                {day}
              </button>
            ))}
          </div>

          {/* Slots table */}
          <div className="p-4">
            {slots.length === 0 ? (
              <p className="py-8 text-center text-gray-400">No timetable data for this day.</p>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase">
                    <th className="pb-2 pr-4">Time</th>
                    <th className="pb-2 pr-4">Subject</th>
                    <th className="pb-2 pr-4">Faculty</th>
                    <th className="pb-2 pr-4">Room</th>
                    <th className="pb-2 pr-4">Type</th>
                    <th className="pb-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {slots.map((slot, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="py-2 pr-4 font-mono text-gray-700">{slot.time}</td>
                      <td className="py-2 pr-4 font-medium text-gray-800">{slot.subject}</td>
                      <td className="py-2 pr-4 text-gray-600">{slot.faculty}</td>
                      <td className="py-2 pr-4 text-gray-600">{slot.room}</td>
                      <td className="py-2 pr-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          slot.type === 'lab' ? 'bg-purple-100 text-purple-700' :
                          slot.type === 'tutorial' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>{slot.type}</span>
                      </td>
                      <td className="py-2">
                        <button
                          onClick={() => {
                            setEditSlot(slot);
                            setEditSlotIndex(i);
                            setEditDocId(`${branch}_${division}_${activeDay}`);
                          }}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {editSlot && (
        <SlotModal
          slot={editSlot}
          docId={editDocId}
          onClose={() => setEditSlot(null)}
          onSave={handleSaveSlot}
        />
      )}
    </div>
  );
}
