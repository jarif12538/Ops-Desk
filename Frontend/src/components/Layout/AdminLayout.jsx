import { useAuth } from '../../context/AuthContext';
import Sidebar, { Icon, getAvatarColor, getInitials } from './Sidebar';

export default function AdminLayout({ children, title, subtitle }) {
  const { currentUser } = useAuth();

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-content">
        {/* Topbar */}
        <header className="topbar">
          <div style={{ flex: 1 }}>
            {title && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>{title}</span>
                {subtitle && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{subtitle}</span>}
              </div>
            )}
          </div>

          {/* Right side of topbar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Current time */}
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Icon name="grid" size={14} />
              <span>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            </div>

            {/* User pill */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              background: 'var(--surface-card2)',
              border: '1px solid var(--surface-border)',
              borderRadius: 10,
              padding: '0.4rem 0.75rem',
            }}>
              <div
                className="avatar avatar-sm"
                style={{ background: getAvatarColor(`${currentUser?.first_name}${currentUser?.last_name}`) }}
              >
                {getInitials(currentUser)}
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {currentUser?.first_name} {currentUser?.last_name}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', lineHeight: 1 }}>
                  {currentUser?.department || currentUser?.role}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="page-content animate-fadeIn">
          {children}
        </main>
      </div>
    </div>
  );
}
