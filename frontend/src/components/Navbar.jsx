import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = (isAdmin) => [
  { to: '/dashboard',   label: '預約時間軸' },
  { to: '/my-bookings', label: '我的預約' },
  ...(isAdmin ? [{ to: '/admin', label: '管理後台' }] : []),
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const isAdmin = user?.role === 'ADMIN';
  const links = NAV_LINKS(isAdmin);

  function handleLogout() {
    logout();
    navigate('/login');
    setOpen(false);
  }

  function linkClass(to) {
    const active = location.pathname === to;
    const base = 'block px-3 py-2 rounded-lg text-sm font-medium transition-colors';
    if (active) return `${base} ${to === '/admin' ? 'bg-orange-100 text-orange-700' : 'bg-indigo-100 text-indigo-700'}`;
    return `${base} text-gray-600 hover:bg-gray-100`;
  }

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm relative z-30">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <span className="text-base font-bold text-indigo-700 shrink-0">📱 3C 借用系統</span>

          {/* Desktop nav */}
          <div className="hidden sm:flex items-center gap-1">
            {links.map(l => (
              <Link key={l.to} to={l.to} className={linkClass(l.to)}>{l.label}</Link>
            ))}
          </div>

          {/* Desktop user */}
          <div className="hidden sm:flex items-center gap-3">
            <span className="text-sm text-gray-600">
              {user?.username}
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium ${isAdmin ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                {isAdmin ? '管理者' : '成員'}
              </span>
            </span>
            <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-red-600 transition-colors">
              登出
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            className="sm:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            onClick={() => setOpen(o => !o)}
            aria-label="開啟選單"
          >
            {open ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="sm:hidden absolute top-full left-0 right-0 bg-white border-b border-gray-200 shadow-lg">
          <div className="px-4 py-3 space-y-1">
            {links.map(l => (
              <Link key={l.to} to={l.to} className={linkClass(l.to)} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
          </div>
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-sm text-gray-700">
              {user?.username}
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium ${isAdmin ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                {isAdmin ? '管理者' : '成員'}
              </span>
            </span>
            <button onClick={handleLogout} className="text-sm text-red-500 hover:text-red-700 font-medium transition-colors">
              登出
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
