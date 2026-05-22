import { useEffect, useState } from 'react';
import { fetchDashboardStats } from '../services/api';

function StatCard({ label, value, color }) {
  return (
    <div className={`bg-white rounded-xl shadow-sm border-l-4 ${color} p-6`}>
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className="text-3xl font-bold text-gray-800 mt-1">
        {value === null ? <span className="text-gray-300 text-xl">Loading…</span> : value}
      </p>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardStats()
      .then(setStats)
      .catch(() => setStats({ totalStudents: '—', totalFaculty: '—', activeNotices: '—', upcomingEvents: '—' }));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard label="Total Students" value={stats?.totalStudents ?? null} color="border-blue-500" />
        <StatCard label="Total Faculty" value={stats?.totalFaculty ?? null} color="border-green-500" />
        <StatCard label="Active Notices" value={stats?.activeNotices ?? null} color="border-yellow-500" />
        <StatCard label="Upcoming Events" value={stats?.upcomingEvents ?? null} color="border-purple-500" />
      </div>

      <div className="mt-8 bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-700 mb-2">Quick Links</h2>
        <p className="text-sm text-gray-500">
          Use the sidebar to manage students, timetables, notices, events, and FAQs.
          This ERP acts as the secure data provider for the Campus AI Chatbot — all chatbot
          queries go through the REST API, never directly to Firestore.
        </p>
      </div>
    </div>
  );
}
