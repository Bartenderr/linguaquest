import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import ThemeToggle from '../../components/ThemeToggle';

const NAV = [
  { to: '/admin/dashboard', label: '📊 Dashboard' },
  { to: '/admin/audio',     label: '🎵 Audio Pool' },
  { to: '/admin/codes',     label: '🔑 Access Codes' },
  { to: '/admin/analytics', label: '📈 Analytics' },
];

export default function AdminLayout() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try { await api.auth.adminLogout(); } catch {}
    navigate('/admin');
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--color-bg)' }}>
      {/* Sidebar */}
      <aside
        className="w-60 flex-shrink-0 flex flex-col"
        style={{
          background: 'var(--color-surface)',
          borderRight: '1px solid var(--color-border)',
          minHeight: '100vh',
        }}
      >
        <div className="px-5 py-5 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <span className="text-lg font-display font-bold" style={{ color: 'var(--color-primary)' }}>
            Lingua<span style={{ color: 'var(--color-accent)' }}>Quest</span>
          </span>
          <p className="text-xs font-body mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>Admin Panel</p>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-1">
          {NAV.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `px-4 py-2.5 rounded-btn text-sm font-body font-medium transition-all ${isActive ? 'active-nav' : ''}`
              }
              style={({ isActive }) => ({
                background: isActive ? 'rgba(26,71,49,0.10)' : 'transparent',
                color: isActive ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              })}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t flex items-center justify-between" style={{ borderColor: 'var(--color-border)' }}>
          <ThemeToggle />
          <button
            onClick={handleLogout}
            className="text-sm font-body px-3 py-1.5 rounded-btn transition-all"
            style={{ color: 'var(--color-error)', background: 'rgba(239,68,68,0.08)' }}
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
