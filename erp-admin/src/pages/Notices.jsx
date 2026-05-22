import { useEffect, useState } from 'react';
import { fetchNotices, createNotice, updateNotice, deleteNotice } from '../services/api';

const BRANCHES = ['CE', 'EXTC', 'CIVIL', 'MECH'];
const BLANK = { title: '', body: '', targetBranch: '', targetDivision: '', targetYear: '' };

function NoticeModal({ initial, onClose, onSave }) {
  const [form, setForm] = useState(initial || BLANK);
  const [saving, setSaving] = useState(false);

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function handleSave() {
    if (!form.title || !form.body) return;
    setSaving(true);
    try {
      await onSave({
        title: form.title,
        body: form.body,
        targetBranch: form.targetBranch || null,
        targetDivision: form.targetDivision || null,
        targetYear: form.targetYear ? Number(form.targetYear) : null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
        <h3 className="text-lg font-semibold mb-4">{initial?.id ? 'Edit Notice' : 'New Notice'}</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input value={form.title} onChange={(e) => set('title', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Body *</label>
            <textarea value={form.body} onChange={(e) => set('body', e.target.value)} rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Branch (leave blank = all)</label>
              <select value={form.targetBranch || ''} onChange={(e) => set('targetBranch', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All</option>
                {BRANCHES.map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Division</label>
              <input value={form.targetDivision || ''} onChange={(e) => set('targetDivision', e.target.value)}
                placeholder="e.g. D1"
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Year</label>
              <select value={form.targetYear || ''} onChange={(e) => set('targetYear', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All</option>
                {[1,2,3,4].map((y) => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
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

export default function Notices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'new' | noticeObj

  async function load() {
    setLoading(true);
    try {
      const res = await fetchNotices();
      setNotices(res.data.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(data) {
    await createNotice(data);
    load();
  }

  async function handleUpdate(id, data) {
    await updateNotice(id, data);
    load();
  }

  async function handleDelete(id) {
    if (!confirm('Delete this notice?')) return;
    await deleteNotice(id);
    setNotices((n) => n.filter((x) => x.id !== id));
  }

  async function handleToggle(notice) {
    await updateNotice(notice.id, { isActive: !notice.isActive });
    setNotices((n) => n.map((x) => x.id === notice.id ? { ...x, isActive: !x.isActive } : x));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Notices</h1>
        <button onClick={() => setModal('new')}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
          + New Notice
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm divide-y divide-gray-100">
        {loading && <div className="py-12 text-center text-gray-400">Loading…</div>}
        {!loading && notices.length === 0 && (
          <div className="py-12 text-center text-gray-400">No notices yet.</div>
        )}
        {notices.map((n) => (
          <div key={n.id} className="px-5 py-4 flex items-start gap-4">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-800 truncate">{n.title}</p>
              <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{n.body}</p>
              <div className="flex gap-2 mt-1.5 flex-wrap">
                {n.targetBranch && <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">{n.targetBranch}</span>}
                {n.targetDivision && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{n.targetDivision}</span>}
                {n.targetYear && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">Year {n.targetYear}</span>}
                {!n.targetBranch && <span className="text-xs bg-green-50 text-green-600 px-2 py-0.5 rounded-full">All branches</span>}
                <span className="text-xs text-gray-400">{n.publishedAt ? new Date(n.publishedAt).toLocaleDateString() : ''}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => handleToggle(n)}
                className={`text-xs px-2 py-1 rounded-full font-medium ${n.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                {n.isActive ? 'Active' : 'Inactive'}
              </button>
              <button onClick={() => setModal(n)} className="text-xs text-blue-600 hover:underline">Edit</button>
              <button onClick={() => handleDelete(n.id)} className="text-xs text-red-500 hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>

      {modal === 'new' && (
        <NoticeModal onClose={() => setModal(null)} onSave={handleCreate} />
      )}
      {modal && modal !== 'new' && (
        <NoticeModal
          initial={modal}
          onClose={() => setModal(null)}
          onSave={(data) => handleUpdate(modal.id, data)}
        />
      )}
    </div>
  );
}
