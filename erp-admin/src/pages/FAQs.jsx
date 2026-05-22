import { useEffect, useState } from 'react';
import { fetchFAQs, createFAQ, updateFAQ, deleteFAQ } from '../services/api';

const CATEGORIES = ['examination', 'fee', 'policy', 'campus', 'academic'];
const BLANK = { question: '', answer: '', category: 'examination', keywords: '' };

function FAQModal({ initial, onClose, onSave }) {
  const [form, setForm] = useState(
    initial
      ? { ...initial, keywords: (initial.keywords || []).join(', ') }
      : BLANK
  );
  const [saving, setSaving] = useState(false);

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function handleSave() {
    if (!form.question || !form.answer) return;
    setSaving(true);
    try {
      await onSave({
        question: form.question,
        answer: form.answer,
        category: form.category,
        keywords: form.keywords.split(',').map((k) => k.trim()).filter(Boolean),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
        <h3 className="text-lg font-semibold mb-4">{initial?.id ? 'Edit FAQ' : 'New FAQ'}</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question *</label>
            <input value={form.question} onChange={(e) => set('question', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Answer *</label>
            <textarea value={form.answer} onChange={(e) => set('answer', e.target.value)} rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select value={form.category} onChange={(e) => set('category', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Keywords (comma-separated)</label>
            <input value={form.keywords} onChange={(e) => set('keywords', e.target.value)}
              placeholder="attendance, exam, eligibility"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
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

const CATEGORY_COLORS = {
  examination: 'bg-red-50 text-red-700',
  fee: 'bg-green-50 text-green-700',
  policy: 'bg-yellow-50 text-yellow-700',
  campus: 'bg-blue-50 text-blue-700',
  academic: 'bg-purple-50 text-purple-700',
};

export default function FAQs() {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState({});

  async function load() {
    setLoading(true);
    try {
      const res = await fetchFAQs(search ? { query: search } : {});
      setFaqs(res.data.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleDelete(id) {
    if (!confirm('Delete this FAQ?')) return;
    await deleteFAQ(id);
    setFaqs((f) => f.filter((x) => x.id !== id));
  }

  async function handleToggle(faq) {
    await updateFAQ(faq.id, { isActive: !faq.isActive });
    setFaqs((f) => f.map((x) => x.id === faq.id ? { ...x, isActive: !x.isActive } : x));
  }

  // Group by category
  const grouped = CATEGORIES.reduce((acc, cat) => {
    acc[cat] = faqs.filter((f) => f.category === cat);
    return acc;
  }, {});

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">FAQs</h1>
        <button onClick={() => setModal('new')}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
          + New FAQ
        </button>
      </div>

      {/* Search */}
      <div className="flex gap-3 mb-5">
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search FAQs…"
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
          onKeyDown={(e) => e.key === 'Enter' && load()} />
        <button onClick={load}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-sm transition-colors">
          Search
        </button>
      </div>

      {loading && <div className="py-12 text-center text-gray-400">Loading…</div>}

      {CATEGORIES.map((cat) => {
        const items = grouped[cat];
        if (items.length === 0) return null;
        return (
          <div key={cat} className="mb-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500 mb-2 capitalize">{cat}</h2>
            <div className="bg-white rounded-xl shadow-sm divide-y divide-gray-100">
              {items.map((faq) => (
                <div key={faq.id} className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => setExpanded((e) => ({ ...e, [faq.id]: !e[faq.id] }))}
                      className="flex-1 text-left"
                    >
                      <p className="font-medium text-gray-800 text-sm">{faq.question}</p>
                      {expanded[faq.id] && (
                        <p className="text-sm text-gray-600 mt-2 leading-relaxed">{faq.answer}</p>
                      )}
                      {faq.keywords?.length > 0 && (
                        <div className="flex gap-1 flex-wrap mt-1.5">
                          {faq.keywords.map((k) => (
                            <span key={k} className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">{k}</span>
                          ))}
                        </div>
                      )}
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[cat]}`}>{cat}</span>
                      <button onClick={() => handleToggle(faq)}
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${faq.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {faq.isActive ? 'Active' : 'Off'}
                      </button>
                      <button onClick={() => setModal(faq)} className="text-xs text-blue-600 hover:underline">Edit</button>
                      <button onClick={() => handleDelete(faq.id)} className="text-xs text-red-500 hover:underline">Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {modal === 'new' && (
        <FAQModal onClose={() => setModal(null)} onSave={async (data) => { await createFAQ(data); load(); }} />
      )}
      {modal && modal !== 'new' && (
        <FAQModal initial={modal} onClose={() => setModal(null)}
          onSave={async (data) => { await updateFAQ(modal.id, data); load(); }} />
      )}
    </div>
  );
}
