import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/Layout/AdminLayout';
import userService from '../../services/userService';
import taskService from '../../services/taskService';
import groupService from '../../services/groupService';
import announcementService from '../../services/announcementService';
import { Icon, getAvatarColor, getInitials } from '../../components/Layout/Sidebar';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalGroups: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    announcements: 0,
  });
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [groups, setGroups] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    setLoading(true);
    try {
      const [usersRes, tasksRes, groupsRes, annRes] = await Promise.allSettled([
        userService.getAll(),
        taskService.getAll(),
        groupService.getAll(),
        announcementService.getAll(),
      ]);

      const users = usersRes.status === 'fulfilled' ? (usersRes.value.users || usersRes.value || []) : [];
      const tasks = tasksRes.status === 'fulfilled' ? (tasksRes.value.tasks || tasksRes.value || []) : [];
      const grps = groupsRes.status === 'fulfilled' ? (groupsRes.value.groups || groupsRes.value || []) : [];
      const anns = annRes.status === 'fulfilled' ? (annRes.value.announcements || annRes.value || []) : [];

      const activeCount = users.filter((u) => u.isActive !== false).length;
      const onlineCount = users.filter((u) => Boolean(u.isOnline)).length;
      const completedCount = tasks.filter((t) => t.status === 'completed').length;
      const pendingCount = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length;

      setStats({
        totalUsers: users.length,
        activeUsers: activeCount,
        onlineUsers: onlineCount,
        totalGroups: grps.length,
        totalTasks: tasks.length,
        completedTasks: completedCount,
        pendingTasks: pendingCount,
        announcements: anns.length,
      });

      setRecentUsers(users.slice(0, 5));
      setRecentTasks(tasks.slice(0, 5));
      setGroups(grps.slice(0, 4));
      setAnnouncements(anns.slice(0, 3));
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    {
      label: 'Total Members',
      val: stats.totalUsers,
      sub: `${stats.onlineUsers || 0} online • ${stats.activeUsers} active accounts`,
      icon: 'users',
      color: 'var(--brand-400)',
      bg: 'rgba(99,102,241,0.12)',
      link: '/admin/members',
    },
    {
      label: 'Active Groups',
      val: stats.totalGroups,
      sub: 'Organized teams',
      icon: 'layers',
      color: 'var(--accent-teal)',
      bg: 'rgba(20,184,166,0.12)',
      link: '/admin/groups',
    },
    {
      label: 'Pending Tasks',
      val: stats.pendingTasks,
      sub: `${stats.completedTasks} completed`,
      icon: 'check-square',
      color: 'var(--accent-amber)',
      bg: 'rgba(245,158,11,0.12)',
      link: '/admin/tasks',
    },
    {
      label: 'Announcements',
      val: stats.announcements,
      sub: 'Active notices',
      icon: 'megaphone',
      color: 'var(--accent-rose)',
      bg: 'rgba(244,63,94,0.12)',
      link: '/admin/announcements',
    },
  ];

  return (
    <AdminLayout title="Admin Overview" subtitle="System metrics, team management, and organization status">
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
          <div className="spinner" style={{ width: 36, height: 36, border: '3px solid var(--surface-border)', borderTopColor: 'var(--brand-500)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Quick Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
            {statCards.map((card, idx) => (
              <div
                key={idx}
                className="card card-hover"
                style={{ cursor: 'pointer', padding: '1.25rem' }}
                onClick={() => navigate(card.link)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {card.label}
                    </div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.35rem', letterSpacing: '-0.02em' }}>
                      {card.val}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      {card.sub}
                    </div>
                  </div>
                  <div style={{
                    width: 42, height: 42, borderRadius: 12,
                    background: card.bg, color: card.color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Icon name={card.icon} size={20} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Actions Bar */}
          <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Quick Actions</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Jump directly to key administrative tools</div>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/admin/members?action=add')}>
                <Icon name="users" size={15} /> Add Member
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/groups?action=create')}>
                <Icon name="layers" size={15} /> Create Group
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/tasks?action=create')}>
                <Icon name="check-square" size={15} /> Assign Task
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/announcements?action=new')}>
                <Icon name="megaphone" size={15} /> Post Announcement
              </button>
            </div>
          </div>

          {/* Two-Column Content Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
            {/* Recent Members */}
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>Recent Members</h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Latest additions to the organization</p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/members')}>View All</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {recentUsers.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No members found</div>
                ) : (
                  recentUsers.map((user) => (
                    <div
                      key={user._id}
                      className="card-hover"
                      onClick={() => navigate('/admin/members')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.65rem 0.85rem',
                        background: '#ffffff',
                        borderRadius: 8,
                        border: '1px solid var(--surface-border)',
                        cursor: 'pointer',
                        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ position: 'relative' }}>
                          <div
                            className="avatar avatar-sm"
                            style={{ background: getAvatarColor(`${user.first_name}${user.last_name}`) }}
                          >
                            {getInitials(user)}
                          </div>
                          <span
                            style={{
                              position: 'absolute',
                              bottom: -1,
                              right: -1,
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              backgroundColor: user.isOnline ? '#10b981' : '#64748b',
                              border: '1.5px solid var(--surface-card, #1e293b)',
                            }}
                          />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                            {user.first_name} {user.last_name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {user.email} • {user.department || 'General'}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span className={`badge ${user.role === 'admin' ? 'badge-purple' : user.role === 'team_leader' ? 'badge-blue' : 'badge-gray'}`}>
                          {user.role}
                        </span>
                        {user.isOnline ? (
                          <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>
                            ● Online
                          </span>
                        ) : (
                          <span className="badge badge-gray" style={{ fontSize: '0.7rem' }}>
                            Offline
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Tasks */}
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>Task Overview</h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Current team workload and assignments</p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/tasks')}>View All</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {recentTasks.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No tasks assigned yet</div>
                ) : (
                  recentTasks.map((task) => (
                    <div
                      key={task._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.65rem 0.75rem',
                        background: 'var(--surface-card2)',
                        borderRadius: 8,
                        border: '1px solid var(--surface-border)',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1, paddingRight: '0.5rem' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {task.title}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          Assignee: {task.assignee ? `${task.assignee.first_name} ${task.assignee.last_name}` : 'Unassigned'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                        <span className={`badge ${task.priority === 'urgent' || task.priority === 'high' ? 'badge-red' : task.priority === 'medium' ? 'badge-amber' : 'badge-gray'}`}>
                          {task.priority || 'medium'}
                        </span>
                        <span className={`badge ${task.status === 'completed' ? 'badge-green' : task.status === 'in_progress' ? 'badge-blue' : 'badge-amber'}`}>
                          {task.status?.replace('_', ' ') || 'pending'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Groups & Announcements Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
            {/* Groups Summary */}
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>Teams & Groups</h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Organized divisions and their leaders</p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/groups')}>Manage</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {groups.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No groups created yet</div>
                ) : (
                  groups.map((group) => (
                    <div
                      key={group._id}
                      style={{
                        padding: '0.75rem',
                        background: 'var(--surface-card2)',
                        borderRadius: 8,
                        border: '1px solid var(--surface-border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                          {group.name}
                        </div>
                        <span className="badge badge-purple">{group.department || 'General'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        <span>Leader: {group.teamLeader ? `${group.teamLeader.first_name} ${group.teamLeader.last_name}` : 'None'}</span>
                        <span>{group.members?.length || 0} members</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Announcements */}
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>Company Announcements</h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Broadcasts to team members</p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/announcements')}>View All</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {announcements.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No announcements posted</div>
                ) : (
                  announcements.map((ann) => (
                    <div
                      key={ann._id}
                      style={{
                        padding: '0.75rem',
                        background: 'var(--surface-card2)',
                        borderRadius: 8,
                        border: ann.isPinned ? '1px solid rgba(99,102,241,0.4)' : '1px solid var(--surface-border)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                          {ann.isPinned && <span style={{ color: 'var(--brand-400)', fontSize: '0.75rem' }}>📌</span>}
                          <span>{ann.title}</span>
                        </div>
                        <span className={`badge ${ann.priority === 'urgent' ? 'badge-red' : ann.priority === 'important' ? 'badge-amber' : 'badge-blue'}`}>
                          {ann.priority || 'normal'}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ann.content || ann.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
