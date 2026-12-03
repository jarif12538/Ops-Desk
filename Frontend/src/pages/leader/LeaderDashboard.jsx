import { useState, useEffect } from 'react';
import AdminLayout from '../../components/Layout/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import taskService from '../../services/taskService';
import groupService from '../../services/groupService';
import announcementService from '../../services/announcementService';
import { Icon, getAvatarColor, getInitials } from '../../components/Layout/Sidebar';

export default function LeaderDashboard() {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [myGroup, setMyGroup] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  // Create Task Modal
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignee: '',
    priority: 'medium',
    due_date: '',
  });

  useEffect(() => {
    fetchLeaderData();
  }, []);

  async function fetchLeaderData() {
    setLoading(true);
    try {
      const [groupsRes, tasksRes, annRes] = await Promise.allSettled([
        groupService.getAll(),
        taskService.getAll(),
        announcementService.getAll(),
      ]);

      let assignedGroup = null;
      if (groupsRes.status === 'fulfilled') {
        const allGroups = groupsRes.value.groups || groupsRes.value || [];
        assignedGroup = allGroups.find(
          (g) => {
            const leaderId = g.teamLeader?._id || g.teamLeader || g.team_leader?._id || g.team_leader;
            return leaderId && leaderId.toString() === currentUser?._id?.toString();
          }
        ) || allGroups[0] || null;
        setMyGroup(assignedGroup);
      }

      if (tasksRes.status === 'fulfilled') {
        setTasks(tasksRes.value.tasks || tasksRes.value || []);
      }

      if (annRes.status === 'fulfilled') {
        setAnnouncements(annRes.value.announcements || annRes.value || []);
      }
    } catch (err) {
      console.error('Error fetching leader data:', err);
    } finally {
      setLoading(false);
    }
  }

  // Handle create task for team members
  async function handleCreateTask(e) {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage('');
    try {
      const payload = {
        ...taskForm,
        group: myGroup?._id,
      };
      if (!payload.assignee) delete payload.assignee;
      if (!payload.due_date) delete payload.due_date;

      const res = await taskService.create(payload);
      const newTask = res.task || res;
      setTasks((prev) => [newTask, ...prev]);
      setIsTaskModalOpen(false);
      setTaskForm({
        title: '',
        description: '',
        assignee: '',
        priority: 'medium',
        due_date: '',
      });
    } catch (err) {
      setErrorMessage(err.message || 'Failed to send task');
    } finally {
      setActionLoading(false);
    }
  }

  // Handle status update
  async function handleStatusChange(taskId, newStatus) {
    try {
      await taskService.update(taskId, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)));
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  }

  const teamMembers = myGroup?.members || [];
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'completed').length;
  const progressPercent = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  return (
    <AdminLayout title="Team Leader Hub" subtitle="Supervise your squad members, monitor task completion, and delegate work">
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
          <div className="spinner" style={{ width: 32, height: 32, border: '3px solid var(--surface-border)', borderTopColor: 'var(--brand-500)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Group Overview Banner */}
          <div className="card" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, rgba(99,102,241,0.12) 0%, var(--surface-card) 100%)', border: '1px solid rgba(99,102,241,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <span className="badge badge-purple" style={{ marginBottom: '0.5rem' }}>
                  {myGroup?.department || 'Department Team'}
                </span>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {myGroup ? myGroup.name : 'Your Team Hub'}
                </h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.35rem', maxWidth: '600px' }}>
                  {myGroup?.description || 'Manage tasks and observe the progress of assigned team members.'}
                </p>
              </div>

              <button className="btn btn-primary" onClick={() => setIsTaskModalOpen(true)}>
                <Icon name="check-square" size={16} /> Delegate Task to Member
              </button>
            </div>

            {/* Team Progress Metric */}
            <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'var(--surface-card2)', borderRadius: 10, border: '1px solid var(--surface-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Overall Team Task Progress
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--brand-400)' }}>
                  {progressPercent}% ({completedTasks}/{tasks.length} Done)
                </span>
              </div>
              <div style={{ width: '100%', height: 8, background: 'var(--surface-border)', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ width: `${progressPercent}%`, height: '100%', background: 'linear-gradient(90deg, #6366f1, #10b981)', borderRadius: 999, transition: 'width 0.4s ease' }} />
              </div>
            </div>
          </div>

          {/* Grid: Team Members & Active Tasks */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '1.5rem' }}>
            {/* Team Members */}
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Team Members ({teamMembers.length})
                </h3>
              </div>

              {teamMembers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No members assigned to your team yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {teamMembers.map((member) => {
                    const memberTasks = tasks.filter((t) => (t.assignee?._id || t.assignee) === member._id);
                    const memberCompleted = memberTasks.filter((t) => t.status === 'completed').length;
                    return (
                      <div
                        key={member._id}
                        style={{
                          padding: '0.75rem',
                          background: 'var(--surface-card2)',
                          borderRadius: 8,
                          border: '1px solid var(--surface-border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div
                            className="avatar avatar-sm"
                            style={{ background: getAvatarColor(`${member.first_name}${member.last_name}`) }}
                          >
                            {getInitials(member)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                              {member.first_name} {member.last_name}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              {member.position || 'Team Member'} • {member.email}
                            </div>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <span className="badge badge-purple" style={{ fontSize: '0.7rem' }}>
                            {memberCompleted}/{memberTasks.length} Tasks Done
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Team Tasks */}
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Team Tasks ({tasks.length})
                </h3>
              </div>

              {tasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No tasks assigned to your team. Click "Delegate Task to Member" above.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {tasks.map((task) => (
                    <div
                      key={task._id}
                      style={{
                        padding: '0.75rem',
                        background: 'var(--surface-card2)',
                        borderRadius: 8,
                        border: '1px solid var(--surface-border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{task.title}</div>
                          {task.description && (
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{task.description}</p>
                          )}
                        </div>
                        <span className={`badge ${task.priority === 'urgent' || task.priority === 'high' ? 'badge-red' : task.priority === 'medium' ? 'badge-amber' : 'badge-gray'}`} style={{ fontSize: '0.65rem' }}>
                          {task.priority || 'medium'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.65rem', paddingTop: '0.5rem', borderTop: '1px solid var(--surface-border)' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          Assignee: {task.assignee ? `${task.assignee.first_name} ${task.assignee.last_name}` : 'Unassigned'}
                        </span>
                        <select
                          className="input"
                          style={{ width: 'auto', padding: '0.2rem 0.4rem', fontSize: '0.7rem' }}
                          value={task.status}
                          onChange={(e) => handleStatusChange(task._id, e.target.value)}
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Announcements Feed */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem' }}>
              Company & Department Announcements
            </h3>
            {announcements.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No active announcements
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {announcements.map((ann) => (
                  <div
                    key={ann._id}
                    style={{
                      padding: '0.85rem',
                      background: 'var(--surface-card2)',
                      borderRadius: 8,
                      border: ann.isPinned ? '1px solid rgba(99,102,241,0.4)' : '1px solid var(--surface-border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {ann.isPinned && <span>📌</span>}
                        <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{ann.title}</span>
                      </div>
                      <span className="badge badge-purple">{(ann.department === 'all' || !ann.targetDepartment) ? 'All Staff' : (ann.department || ann.targetDepartment)}</span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.4rem', lineHeight: 1.5 }}>
                      {ann.content || ann.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delegate Task Modal */}
      {isTaskModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsTaskModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Delegate Task to Member</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsTaskModalOpen(false)}>✕</button>
            </div>

            {errorMessage && (
              <div className="alert-error">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleCreateTask} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Complete review of pull request #42"
                  className="input"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Instructions</label>
                <textarea
                  rows={3}
                  placeholder="Task details and expected output..."
                  className="input"
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Select Team Member *</label>
                <select
                  required
                  className="input"
                  value={taskForm.assignee}
                  onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}
                >
                  <option value="">-- Choose member --</option>
                  {teamMembers.map((m) => (
                    <option key={m._id} value={m._id}>{m.first_name} {m.last_name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Priority</label>
                  <select
                    className="input"
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="label">Due Date</label>
                  <input
                    type="date"
                    className="input"
                    value={taskForm.due_date}
                    onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsTaskModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Sending...' : 'Send Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
