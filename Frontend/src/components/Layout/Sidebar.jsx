import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = {
  admin: [
    { label: 'Dashboard',      path: '/admin',               icon: 'grid' },
    { label: 'Members',        path: '/admin/members',        icon: 'users' },
    { label: 'Departments',    path: '/admin/departments',    icon: 'building' },
    { label: 'Groups & Teams', path: '/admin/groups',         icon: 'layers' },
    { label: 'Tasks',          path: '/admin/tasks',          icon: 'check-square' },
    { label: 'Announcements',  path: '/admin/announcements',  icon: 'megaphone' },
  ],
  team_leader: [
    { label: 'Dashboard',  path: '/leader',           icon: 'grid' },
    { label: 'My Team',    path: '/leader/team',      icon: 'users' },
    { label: 'Tasks',      path: '/leader/tasks',     icon: 'check-square' },
    { label: 'Announcements', path: '/leader/announcements', icon: 'megaphone' },
  ],
  user: [
    { label: 'My Dashboard', path: '/dashboard', icon: 'grid' },
    { label: 'My Tasks',     path: '/dashboard/tasks', icon: 'check-square' },
    { label: 'Announcements',path: '/dashboard/announcements', icon: 'megaphone' },
  ],
};

function Icon({ name, size = 18 }) {
  const s = { width: size, height: size, strokeWidth: 1.8, stroke: 'currentColor', fill: 'none' };
  const icons = {
    grid:         <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    users:        <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></>,
    building:     <><path d="M3 21h18M9 21V7l6-4v18M13 21V9h4v12"/><path d="M9 7H5v14h4"/></>,
    layers:       <><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></>,
    'check-square':<><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></>,
    megaphone:    <><path d="M3 11l19-9-9 19-2-8-8-2z"/></>,
    logout:       <><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></>,
    chevron:      <><polyline points="9 18 15 12 9 6"/></>,
    shield:       <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>,
    plus:         <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
  };
  return (
    <svg style={s} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
}

function getAvatarColor(name = '') {
  const colors = [
    'linear-gradient(135deg,#6366f1,#8b5cf6)',
    'linear-gradient(135deg,#3b82f6,#06b6d4)',
    'linear-gradient(135deg,#10b981,#14b8a6)',
    'linear-gradient(135deg,#f59e0b,#ef4444)',
    'linear-gradient(135deg,#ec4899,#8b5cf6)',
  ];
  let hash = 0;
  for (const c of name) hash = c.charCodeAt(0) + hash * 31;
  return colors[Math.abs(hash) % colors.length];
}

function getInitials(user) {
  if (!user) return '?';
  return `${user.first_name?.[0] ?? ''}${user.last_name?.[0] ?? ''}`.toUpperCase();
}

export default function Sidebar() {
  const { currentUser, signout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = NAV_ITEMS[currentUser?.role] || NAV_ITEMS.user;

  function isActive(path) {
    if (path === '/admin' || path === '/leader' || path === '/dashboard') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  }

  function handleSignout() {
    signout();
    navigate('/signin');
  }

  const roleLabel = {
    admin: 'Administrator',
    team_leader: 'Team Leader',
    user: 'Member',
  }[currentUser?.role] || 'Member';

  const roleBadge = {
    admin: 'badge-purple',
    team_leader: 'badge-blue',
    user: 'badge-gray',
  }[currentUser?.role] || 'badge-gray';

  return (
    <aside className="sidebar" style={{ width: collapsed ? '64px' : 'var(--sidebar-w)' }}>
      {/* Logo */}
      <div style={{ padding: '1.25rem 1rem', borderBottom: '1px solid var(--surface-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(135deg, #ffffff, #f1f5f9)',
            border: '1px solid var(--surface-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '3px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
            overflow: 'hidden',
          }}>
            <img
              src="/workflow-logo.png"
              alt="Workflow Logo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.12))',
              }}
            />
          </div>
          {!collapsed && (
            <div className="animate-fadeIn">
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                Ops-Desk
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{roleLabel} Suite</div>
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '0.75rem 0', overflowY: 'auto' }}>
        {!collapsed && (
          <div style={{ padding: '0 1.25rem 0.5rem', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Navigation
          </div>
        )}
        {navItems.map((item) => (
          <button
            key={item.path}
            className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
            title={collapsed ? item.label : undefined}
            style={{ justifyContent: collapsed ? 'center' : 'flex-start', width: collapsed ? 'auto' : undefined, margin: collapsed ? '2px auto' : undefined }}
          >
            <Icon name={item.icon} size={17} />
            {!collapsed && <span>{item.label}</span>}
            {!collapsed && isActive(item.path) && (
              <div style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: 'var(--brand-400)' }} />
            )}
          </button>
        ))}
      </nav>

      {/* User */}
      <div style={{ borderTop: '1px solid var(--surface-border)', padding: '0.875rem' }}>
        {!collapsed ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              className="avatar avatar-md"
              style={{ background: getAvatarColor(`${currentUser?.first_name}${currentUser?.last_name}`) }}
            >
              {getInitials(currentUser)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {currentUser?.first_name} {currentUser?.last_name}
              </div>
              <span className={`badge ${roleBadge}`} style={{ marginTop: 2 }}>{roleLabel}</span>
            </div>
            <button className="btn btn-ghost btn-icon" onClick={handleSignout} title="Sign out">
              <Icon name="logout" size={16} />
            </button>
          </div>
        ) : (
          <button className="btn btn-ghost btn-icon" onClick={handleSignout} title="Sign out" style={{ width: '100%', justifyContent: 'center' }}>
            <Icon name="logout" size={16} />
          </button>
        )}
      </div>
    </aside>
  );
}

export { Icon, getAvatarColor, getInitials };
