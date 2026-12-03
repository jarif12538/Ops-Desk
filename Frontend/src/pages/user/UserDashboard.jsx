import { useState, useEffect } from 'react';
import AdminLayout from '../../components/Layout/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import taskService from '../../services/taskService';
import announcementService from '../../services/announcementService';
import { Icon } from '../../components/Layout/Sidebar';

export default function UserDashboard() {
  const { currentUser } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
  }, []);

  async function fetchUserData() {
    setLoading(true);
    try {
      const [tRes, aRes] = await Promise.allSettled([
        taskService.getAll(),
        announcementService.getAll(),
      ]);

      if (tRes.status === 'fulfilled') {
        const allTasks = tRes.value.tasks || tRes.value || [];
        // Filter tasks assigned to this user
        const myTasks = allTasks.filter(
          (t) => (t.assignee?._id || t.assignee) === currentUser?._id
        );
        setTasks(myTasks);
      }

      if (aRes.status === 'fulfilled') {
        setAnnouncements(aRes.value.announcements || aRes.value || []);
      }
    } catch (err) {
      console.error('Error fetching user dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }

  // Update task status
  async function handleStatusChange(taskId, newStatus) {
    try {
      await taskService.update(taskId, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)));
    } catch (err) {
      alert(err.message || 'Failed to update task status');
    }
  }

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const pendingCount = tasks.filter((t) => t.status === 'pending').length;

  return (
    <AdminLayout title="Worker Workspace" subtitle="Your assigned tasks, team updates, and company announcements">
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
          <div className="spinner" style={{ width: 32, height: 32, border: '3px solid var(--surface-border)', borderTopColor: 'var(--brand-500)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Welcome Profile Card */}
          <div className="card" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, var(--surface-card) 100%)', border: '1px solid rgba(99,102,241,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <span className="badge badge-purple" style={{ marginBottom: '0.4rem' }}>
                  {currentUser?.department || 'General'} Department
                </span>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Welcome back, {currentUser?.first_name}!
                </h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  {currentUser?.position || 'Team Member'} • @{currentUser?.username}
                </p>
              </div>

              {/* Task Summary Badges */}
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ padding: '0.6rem 1rem', background: 'var(--surface-card2)', borderRadius: 8, border: '1px solid var(--surface-border)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pending</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-amber)' }}>{pendingCount}</div>
                </div>
                <div style={{ padding: '0.6rem 1rem', background: 'var(--surface-card2)', borderRadius: 8, border: '1px solid var(--surface-border)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>In Progress</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--brand-400)' }}>{inProgressCount}</div>
                </div>
                <div style={{ padding: '0.6rem 1rem', background: 'var(--surface-card2)', borderRadius: 8, border: '1px solid var(--surface-border)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Completed</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>{completedCount}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Two Columns: My Assigned Tasks & Announcements */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '1.5rem' }}>
            {/* My Tasks */}
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  My Assigned Tasks ({tasks.length})
                </h3>
              </div>

              {tasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🎉</div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>All caught up!</div>
                  <div style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>No pending tasks assigned to you right now.</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {tasks.map((task) => (
                    <div
                      key={task._id}
                      style={{
                        padding: '1rem',
                        background: 'var(--surface-card2)',
                        borderRadius: 10,
                        border: '1px solid var(--surface-border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>{task.title}</h4>
                        <span className={`badge ${task.priority === 'urgent' || task.priority === 'high' ? 'badge-red' : task.priority === 'medium' ? 'badge-amber' : 'badge-gray'}`}>
                          {task.priority || 'medium'}
                        </span>
                      </div>

                      {task.description && (
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.4rem', lineHeight: 1.5 }}>
                          {task.description}
                        </p>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.85rem', paddingTop: '0.6rem', borderTop: '1px solid var(--surface-border)' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {task.due_date ? `Due: ${new Date(task.due_date).toLocaleDateString()}` : 'No due date'}
                        </span>

                        <select
                          className="input"
                          style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.75rem', fontWeight: 600 }}
                          value={task.status}
                          onChange={(e) => handleStatusChange(task._id, e.target.value)}
                        >
                          <option value="pending">⏳ Pending</option>
                          <option value="in_progress">⚡ In Progress</option>
                          <option value="completed">✅ Completed</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Announcements */}
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Company Notice Board
                </h3>
              </div>

              {announcements.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No active announcements posted.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {announcements.map((ann) => (
                    <div
                      key={ann._id}
                      style={{
                        padding: '1rem',
                        background: 'var(--surface-card2)',
                        borderRadius: 10,
                        border: ann.isPinned ? '1px solid rgba(99,102,241,0.4)' : '1px solid var(--surface-border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {ann.isPinned && <span>📌</span>}
                          <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{ann.title}</span>
                        </div>
                        <span className={`badge ${ann.priority === 'urgent' ? 'badge-red' : ann.priority === 'important' ? 'badge-amber' : 'badge-blue'}`}>
                          {ann.priority || 'normal'}
                        </span>
                      </div>

                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem', lineHeight: 1.5 }}>
                        {ann.content || ann.message}
                      </p>

                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.6rem' }}>
                        {new Date(ann.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
