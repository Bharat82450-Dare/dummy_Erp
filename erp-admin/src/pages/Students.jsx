import { useEffect, useState } from 'react';
import { fetchUsers, toggleUserStatus } from '../services/api';
import DataTable from '../components/DataTable';

const BRANCHES = ['CE', 'EXTC', 'CIVIL', 'MECH'];
const ALL_DIVISIONS = [
  'D1','D2','D3','D4','A1','A2','A3','A4','B1','B2','B3','B4','C1','C2','C3','C4',
];

export default function Students() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({ branch: '', division: '', year: '', search: '' });

  async function load(pageNum = 1) {
    setLoading(true);
    try {
      const params = { page: pageNum };
      if (filters.branch) params.branch = filters.branch;
      if (filters.division) params.division = filters.division;
      if (filters.year) params.year = filters.year;

      const res = await fetchUsers(params);
      let data = res.data.data.users;

      if (filters.search) {
        const q = filters.search.toLowerCase();
        data = data.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            (u.prn || '').toLowerCase().includes(q)
        );
      }

      setUsers(data);
      setTotal(res.data.data.total);
      setTotalPages(res.data.data.totalPages);
    } catch {
      // silently fail; a real app would show an error toast
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(page); }, [page]);

  async function handleToggle(uid, current) {
    await toggleUserStatus(uid, !current);
    setUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, isActive: !current } : u))
    );
  }

  const columns = [
    { key: 'prn', label: 'PRN' },
    { key: 'name', label: 'Name' },
    { key: 'branch', label: 'Branch' },
    { key: 'division', label: 'Division' },
    { key: 'year', label: 'Year' },
    { key: 'role', label: 'Role', render: (r) => (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
        r.role === 'admin' ? 'bg-red-100 text-red-700' :
        r.role === 'faculty' ? 'bg-blue-100 text-blue-700' :
        'bg-gray-100 text-gray-600'
      }`}>{r.role}</span>
    )},
    { key: 'isActive', label: 'Status', render: (r) => (
      <button
        onClick={() => handleToggle(r.uid, r.isActive)}
        className={`px-2 py-0.5 rounded-full text-xs font-medium transition-colors ${
          r.isActive
            ? 'bg-green-100 text-green-700 hover:bg-green-200'
            : 'bg-red-100 text-red-700 hover:bg-red-200'
        }`}
      >
        {r.isActive ? 'Active' : 'Inactive'}
      </button>
    )},
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Students & Faculty</h1>
        <span className="text-sm text-gray-500">{total} total</span>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-5 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search name or PRN…"
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-52 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={filters.branch}
          onChange={(e) => setFilters((f) => ({ ...f, branch: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Branches</option>
          {BRANCHES.map((b) => <option key={b}>{b}</option>)}
        </select>
        <select
          value={filters.division}
          onChange={(e) => setFilters((f) => ({ ...f, division: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Divisions</option>
          {ALL_DIVISIONS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select
          value={filters.year}
          onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Years</option>
          {[1,2,3,4].map((y) => <option key={y} value={y}>Year {y}</option>)}
        </select>
        <button
          onClick={() => { setPage(1); load(1); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-sm transition-colors"
        >
          Apply
        </button>
        <button
          onClick={() => { setFilters({ branch:'', division:'', year:'', search:'' }); setPage(1); load(1); }}
          className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-4 py-1.5 rounded-lg text-sm transition-colors"
        >
          Reset
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4">
        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading…</div>
        ) : (
          <DataTable columns={columns} data={users} />
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between mt-4 text-sm">
          <span className="text-gray-500">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
