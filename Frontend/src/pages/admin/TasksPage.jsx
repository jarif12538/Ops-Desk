import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/Layout/AdminLayout';
import taskService from '../../services/taskService';
import userService from '../../services/userService';
import groupService from '../../services/groupService';
import { Icon, getAvatarColor, getInitials } from '../../components/Layout/Sidebar';

export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [viewMode, setViewMode] = useState('board'); // 'board' or 'list'
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Form
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignee: '',
    group: '',
    status: 'pending',
    priority: 'medium',
    due_date: '',
  });

  useEffect(() => {
    fetchData();
    if (searchParams.get('action') === 'create') {
      setIsCreateModalOpen(true);
    }
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [tRes, uRes, gRes] = await Promise.allSettled([
        taskService.getAll(),
        userService.getAll(),
        groupService.getAll(),
      ]);

      if (tRes.status === 'fulfilled') {
        setTasks(tRes.value.tasks || tRes.value || []);
      }
      if (uRes.status === 'fulfilled') {
        setUsers(uRes.value.users || uRes.value || []);
      }
      if (gRes.status === 'fulfilled') {
        setGroups(gRes.value.groups || gRes.value || []);
      }
    } catch (err) {
      console.error('Error fetching tasks data:', err);
    } finally {
      setLoading(false);
    }
  }

  // Filter logic
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      t.title?.toLowerCase().includes(search.toLowerCase()) ||
      t.description?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    const assigneeId = t.assignee?._id || t.assignee;
    const matchesAssignee = assigneeFilter === 'all' || assigneeId === assigneeFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesAssignee;
  });

  // Create Task
  async function handleCreateTask(e) {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage('');
    try {
      const payload = { ...taskForm };
      if (!payload.assignee) delete payload.assignee;
      if (!payload.group) delete payload.group;
      if (!payload.due_date) delete payload.due_date;

      const res = await taskService.create(payload);
      const newTask = res.task || res;
      setTasks((prev) => [newTask, ...prev]);
      setIsCreateModalOpen(false);
      resetTaskForm();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to create task');
    } finally {
      setActionLoading(false);
    }
  }

  // Edit Task
  async function handleEditTask(e) {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage('');
    try {
      const payload = { ...taskForm };
      if (!payload.assignee) payload.assignee = null;
      if (!payload.group) payload.group = null;
      if (!payload.due_date) payload.due_date = null;

      const res = await taskService.update(selectedTask._id, payload);
      const updatedTask = res.task || res;
      setTasks((prev) => prev.map((t) => (t._id === selectedTask._id ? updatedTask : t)));
      setIsEditModalOpen(false);
      resetTaskForm();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update task');
    } finally {
      setActionLoading(false);
    }
  }

  // Quick Status Change
  async function handleStatusChange(taskId, newStatus) {
    try {
      const res = await taskService.update(taskId, { status: newStatus });
      const updated = res.task || res;
      setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)));
    } catch (err) {
      alert(err.message || 'Failed to update task status');
    }
  }

  // Delete Task
  async function handleDeleteTask(taskId) {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await taskService.delete(taskId);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    } catch (err) {
      alert(err.message || 'Failed to delete task');
    }
  }

  function openEditModal(task) {
    setSelectedTask(task);
    setTaskForm({
      title: task.title || '',
      description: task.description || '',
      assignee: task.assignee?._id || task.assignee || '',
      group: task.group?._id || task.group || '',
      status: task.status || 'pending',
      priority: task.priority || 'medium',
      due_date: task.due_date ? new Date(task.due_date).toISOString().split('T')[0] : '',
    });
    setErrorMessage('');
    setIsEditModalOpen(true);
  }

  function resetTaskForm() {
    setTaskForm({
      title: '',
      description: '',
      assignee: '',
      group: '',
      status: 'pending',
      priority: 'medium',
      due_date: '',
    });
    setSelectedTask(null);
    setErrorMessage('');
  }

  const columns = [
    { id: 'pending', title: 'Pending', color: 'var(--accent-amber)' },
    { id: 'in_progress', title: 'In Progress', color: 'var(--brand-400)' },
    { id: 'completed', title: 'Completed', color: 'var(--accent-emerald)' },
  ];

  return (
    <AdminLayout title="Task Delegation & Tracking" subtitle="Assign work, monitor member progress, and update tasks">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Filter Controls Bar */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ flex: '1 1 240px' }}>
              <input
                type="text"
                className="input"
                placeholder="Search tasks by title or details..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              <select
                className="input"
                style={{ width: 'auto' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>

              <select
                className="input"
                style={{ width: 'auto' }}
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="all">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <select
                className="input"
                style={{ width: 'auto' }}
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
              >
                <option value="all">All Assignees</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>{u.first_name} {u.last_name}</option>
                ))}
              </select>

              <div style={{ display: 'flex', border: '1px solid var(--surface-border)', borderRadius: 8, overflow: 'hidden' }}>
                <button
                  className={`btn btn-sm ${viewMode === 'board' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ borderRadius: 0 }}
                  onClick={() => setViewMode('board')}
                >
                  Board
                </button>
                <button
                  className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ borderRadius: 0 }}
                  onClick={() => setViewMode('list')}
                >
                  List
                </button>
              </div>

              <button
                className="btn btn-primary"
                onClick={() => {
                  resetTaskForm();
                  setIsCreateModalOpen(true);
                }}
              >
                <Icon name="check-square" size={16} /> Assign Task
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
            <div className="spinner" style={{ width: 32, height: 32, border: '3px solid var(--surface-border)', borderTopColor: 'var(--brand-500)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
            No tasks found. Click "Assign Task" to create and delegate your first task.
          </div>
        ) : viewMode === 'board' ? (
          /* Kanban Board View */
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', alignItems: 'start' }}>
            {columns.map((col) => {
              const colTasks = filteredTasks.filter((t) => t.status === col.id);
              return (
                <div
                  key={col.id}
                  style={{
                    background: 'var(--surface-card)',
                    border: '1px solid var(--surface-border)',
                    borderRadius: 12,
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  {/* Column Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.5rem', borderBottom: '1px solid var(--surface-border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: col.color }} />
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{col.title}</span>
                    </div>
                    <span className="badge badge-gray">{colTasks.length}</span>
                  </div>

                  {/* Tasks in column */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minHeight: '150px' }}>
                    {colTasks.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        No {col.title.toLowerCase()} tasks
                      </div>
                    ) : (
                      colTasks.map((task) => (
                        <div
                          key={task._id}
                          className="card card-hover"
                          style={{ padding: '0.875rem', background: 'var(--surface-card2)', border: '1px solid var(--surface-border)' }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                            <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                              {task.title}
                            </h4>
                            <span className={`badge ${task.priority === 'urgent' || task.priority === 'high' ? 'badge-red' : task.priority === 'medium' ? 'badge-amber' : 'badge-gray'}`} style={{ fontSize: '0.65rem' }}>
                              {task.priority || 'medium'}
                            </span>
                          </div>

                          {task.description && (
                            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.4rem', lineHeight: 1.4 }}>
                              {task.description}
                            </p>
                          )}

                          {/* Task Metadata & Assignee */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.85rem', paddingTop: '0.6rem', borderTop: '1px solid var(--surface-border)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              {task.assignee ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                  <div
                                    className="avatar avatar-sm"
                                    style={{ width: 22, height: 22, fontSize: '0.65rem', background: getAvatarColor(`${task.assignee.first_name}${task.assignee.last_name}`) }}
                                  >
                                    {getInitials(task.assignee)}
                                  </div>
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                                    {task.assignee.first_name}
                                  </span>
                                </div>
                              ) : (
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Unassigned</span>
                              )}
                            </div>

                            <div style={{ display: 'flex', gap: '0.35rem' }}>
                              <button
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '0.2rem 0.4rem', fontSize: '0.7rem' }}
                                onClick={() => openEditModal(task)}
                              >
                                Edit
                              </button>
                              <button
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '0.2rem 0.4rem', fontSize: '0.7rem', color: 'var(--accent-rose)' }}
                                onClick={() => handleDeleteTask(task._id)}
                              >
                                ✕
                              </button>
                            </div>
                          </div>

                          {/* Quick move dropdown */}
                          <div style={{ marginTop: '0.5rem' }}>
                            <select
                              className="input"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                              value={task.status}
                              onChange={(e) => handleStatusChange(task._id, e.target.value)}
                            >
                              <option value="pending">Move to: Pending</option>
                              <option value="in_progress">Move to: In Progress</option>
                              <option value="completed">Move to: Completed</option>
                            </select>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* List View */
          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--surface-card2)', textAlign: 'left', borderBottom: '1px solid var(--surface-border)' }}>
                    <th style={{ padding: '0.75rem 1.25rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Task</th>
                    <th style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assignee</th>
                    <th style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Priority</th>
                    <th style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</th>
                    <th style={{ padding: '0.75rem 1.25rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.map((task) => (
                    <tr key={task._id} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                      <td style={{ padding: '0.75rem 1.25rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{task.title}</div>
                        {task.description && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {task.description}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        {task.assignee ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div
                              className="avatar avatar-sm"
                              style={{ width: 22, height: 22, fontSize: '0.65rem', background: getAvatarColor(`${task.assignee.first_name}${task.assignee.last_name}`) }}
                            >
                              {getInitials(task.assignee)}
                            </div>
                            <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                              {task.assignee.first_name} {task.assignee.last_name}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Unassigned</span>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span className={`badge ${task.priority === 'urgent' || task.priority === 'high' ? 'badge-red' : task.priority === 'medium' ? 'badge-amber' : 'badge-gray'}`}>
                          {task.priority || 'medium'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span className={`badge ${task.status === 'completed' ? 'badge-green' : task.status === 'in_progress' ? 'badge-blue' : 'badge-amber'}`}>
                          {task.status?.replace('_', ' ') || 'pending'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 1.25rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(task)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTask(task._id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create / Assign Task Modal */}
      {isCreateModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsCreateModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Assign New Task</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsCreateModalOpen(false)}>✕</button>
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
                  placeholder="e.g. Implement user authentication test suite"
                  className="input"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Description / Instructions</label>
                <textarea
                  rows={3}
                  placeholder="Provide detailed instructions for the worker..."
                  className="input"
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Assign Member *</label>
                  <select
                    className="input"
                    value={taskForm.assignee}
                    onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.first_name} {u.last_name} ({u.department || 'General'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Assign Group / Team</label>
                  <select
                    className="input"
                    value={taskForm.group}
                    onChange={(e) => setTaskForm({ ...taskForm, group: e.target.value })}
                  >
                    <option value="">No Group</option>
                    {groups.map((g) => (
                      <option key={g._id} value={g._id}>{g.name}</option>
                    ))}
                  </select>
                </div>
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
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreateModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Assigning...' : 'Assign Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit / Reassign Task Modal */}
      {isEditModalOpen && selectedTask && (
        <div className="modal-backdrop" onClick={() => setIsEditModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Edit / Reassign Task</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsEditModalOpen(false)}>✕</button>
            </div>

            {errorMessage && (
              <div className="alert-error">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleEditTask} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Task Title *</label>
                <input
                  type="text"
                  required
                  className="input"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Description / Instructions</label>
                <textarea
                  rows={3}
                  className="input"
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Reassign To Member</label>
                  <select
                    className="input"
                    value={taskForm.assignee}
                    onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.first_name} {u.last_name} ({u.department || 'General'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Status</label>
                  <select
                    className="input"
                    value={taskForm.status}
                    onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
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
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Saving...' : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
