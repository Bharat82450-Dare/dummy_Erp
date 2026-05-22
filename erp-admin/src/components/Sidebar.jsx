import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/students', label: 'Students', icon: '👤' },
  { to: '/timetable', label: 'Timetable', icon: '📅' },
  { to: '/notices', label: 'Notices', icon: '📢' },
  { to: '/events', label: 'Events', icon: '🎯' },
  { to: '/faqs', label: 'FAQs', icon: '❓' },
];

export default function Sidebar() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <aside className="flex flex-col h-screen w-56 bg-slate-900 text-slate-100 shrink-0">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-slate-700">
        <span className="text-lg font-bold tracking-tight text-white">Campus ERP</span>
        <p className="text-xs text-slate-400 mt-0.5">Admin Panel</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 overflow-y-auto">
        {NAV.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-6 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <span className="text-base">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User info + logout */}
      <div className="border-t border-slate-700 px-4 py-3">
        <p className="text-xs text-slate-400 truncate mb-2">{currentUser?.email}</p>
        <button
          onClick={handleLogout}
          className="w-full text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 py-1.5 px-3 rounded transition-colors"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
