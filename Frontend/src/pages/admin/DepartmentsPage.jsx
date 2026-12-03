import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/Layout/AdminLayout';
import userService from '../../services/userService';
import groupService from '../../services/groupService';
import departmentService from '../../services/departmentService';
import { Icon, getAvatarColor, getInitials } from '../../components/Layout/Sidebar';

function formatLastActive(dateStr, isOnline) {
  if (isOnline) return 'Active now';
  if (!dateStr) return 'Never';
  const diff = Math.max(0, Date.now() - new Date(dateStr).getTime());
  const mins = Math.floor(diff / (1000 * 60));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function DepartmentsPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [departments, setDepartments] = useState([]); // from Department model
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState(null);

  // Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [uRes, gRes, dRes] = await Promise.allSettled([
        userService.getAll(),
        groupService.getAll(),
        departmentService.getAll(),
      ]);

      const allUsers = uRes.status === 'fulfilled' ? (uRes.value.users || uRes.value || []) : [];
      const allGroups = gRes.status === 'fulfilled' ? (gRes.value.groups || gRes.value || []) : [];
      const allDepts = dRes.status === 'fulfilled' ? (dRes.value || []) : [];

      setUsers(allUsers);
      setGroups(allGroups);
      setDepartments(allDepts);

      if (allDepts.length > 0) {
        setSelectedDept(allDepts[0].name);
      } else if (allUsers.length > 0) {
        setSelectedDept(allUsers[0].department || 'General');
      }
    } catch (err) {
      console.error('Error fetching departments:', err);
    } finally {
      setLoading(false);
    }
  }

  // Build per-department stats from users and groups
  const deptMap = {};
  departments.forEach((d) => {
    deptMap[d.name] = { ...d, members: [], groups: [], activeCount: 0, onlineCount: 0 };
  });
  // Also include users not in any registered department (fallback bucket)
  users.forEach((u) => {
    const dept = u.department || 'General';
    if (!deptMap[dept]) {
      deptMap[dept] = { name: dept, members: [], groups: [], activeCount: 0, onlineCount: 0, _unregistered: true };
    }
    deptMap[dept].members.push(u);
    if (u.isActive !== false) deptMap[dept].activeCount++;
    if (Boolean(u.isOnline)) deptMap[dept].onlineCount++;
  });
  groups.forEach((g) => {
    const dept = g.department || 'General';
    if (deptMap[dept]) {
      deptMap[dept].groups.push(g);
    }
  });

  const departmentList = Object.values(deptMap);
  const currentDeptData = selectedDept ? deptMap[selectedDept] : null;

  // --- Handlers ---
  function handleOpenAdd() {
    setFormData({ name: '', description: '' });
    setErrorMessage('');
    setIsAddModalOpen(true);
  }

  function handleOpenEdit(dept) {
    setEditingDept(dept);
    setFormData({ name: dept.name || '', description: dept.description || '' });
    setErrorMessage('');
    setIsEditModalOpen(true);
  }

  async function handleDelete(dept) {
    if (dept._unregistered) {
      alert('This department was derived from user data. To remove it, change or clear the department on the affected members.');
      return;
    }
    if (!window.confirm(`Delete department "${dept.name}"? Members in this department will become unassigned.`)) return;
    try {
      await departmentService.delete(dept._id);
      setDepartments((prev) => prev.filter((d) => d._id !== dept._id));
      if (selectedDept === dept.name) setSelectedDept(null);
    } catch (err) {
      alert(err.message || 'Failed to delete department');
    }
  }

  async function handleAddSubmit(e) {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMessage('Department name is required.');
      return;
    }
    setActionLoading(true);
    setErrorMessage('');
    try {
      const newDept = await departmentService.create(formData);
      setDepartments((prev) => [...prev, newDept].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedDept(newDept.name);
      setIsAddModalOpen(false);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to create department');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMessage('Department name is required.');
      return;
    }
    setActionLoading(true);
    setErrorMessage('');
    try {
      const updated = await departmentService.update(editingDept._id, formData);
      setDepartments((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
      if (selectedDept === editingDept.name) setSelectedDept(updated.name);
      setIsEditModalOpen(false);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update department');
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <AdminLayout title="Departments" subtitle="Manage organizational departments and view member distribution">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Top Summary Card */}
        <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Department Overview</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {departments.length} registered departments across the organization
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={handleOpenAdd}>
            <Icon name="plus" size={15} /> Add Department
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
            <div className="spinner" style={{ width: 32, height: 32, border: '3px solid var(--surface-border)', borderTopColor: 'var(--brand-500)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : departmentList.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
            <p style={{ marginBottom: '1rem' }}>No departments found.</p>
            <button className="btn btn-primary" onClick={handleOpenAdd}>+ Create Your First Department</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {departmentList.map((dept) => (
              <div
                key={dept._id || dept.name}
                className="card card-hover"
                style={{
                  padding: '1.25rem',
                  cursor: 'pointer',
                  border: selectedDept === dept.name ? '1px solid var(--brand-500)' : '1px solid var(--surface-border)',
                }}
                onClick={() => setSelectedDept(dept.name)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(99,102,241,0.15)', color: 'var(--brand-400)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="building" size={16} />
                    </div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{dept.name}</h4>
                  </div>
                  <span className="badge badge-purple">{dept.members.length} members</span>
                </div>

                {dept.description && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>{dept.description}</p>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '1rem', background: 'var(--surface-card2)', padding: '0.75rem', borderRadius: 8, border: '1px solid var(--surface-border)' }}>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Online</div>
                    <div style={{ fontSize: '1rem', fontWeight: 700, color: dept.onlineCount > 0 ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                      {dept.onlineCount}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Members</div>
                    <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {dept.members?.length ?? 0}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Teams</div>
                    <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--brand-400)' }}>
                      {dept.groups?.length ?? 0}
                    </div>
                  </div>
                </div>

                {!dept._unregistered && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', justifyContent: 'flex-end' }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ fontSize: '0.75rem' }}
                      onClick={(e) => { e.stopPropagation(); handleOpenEdit(dept); }}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      style={{ fontSize: '0.75rem' }}
                      onClick={(e) => { e.stopPropagation(); handleDelete(dept); }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Selected Department Members Table */}
        {currentDeptData && (
          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                  {currentDeptData.name} — Staff Directory ({currentDeptData.members.length})
                </h3>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/members')}>
                Manage All Members
              </button>
            </div>

            {currentDeptData.members.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
                No members currently assigned to {currentDeptData.name}.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-card2)', textAlign: 'left', borderBottom: '1px solid var(--surface-border)' }}>
                      <th style={{ padding: '0.75rem 1.25rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Employee</th>
                      <th style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Role</th>
                      <th style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Position</th>
                      <th style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Presence</th>
                      <th style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Account</th>
                      <th style={{ padding: '0.75rem 1.25rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentDeptData.members.map((user) => (
                      <tr key={user._id} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                        <td style={{ padding: '0.75rem 1.25rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div style={{ position: 'relative' }}>
                              <div className="avatar avatar-sm" style={{ background: getAvatarColor(`${user.first_name}${user.last_name}`) }}>
                                {getInitials(user)}
                              </div>
                              <span
                                title={user.isOnline ? 'Online now' : `Offline (Last active: ${formatLastActive(user.lastActive, false)})`}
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
                              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                                {user.first_name} {user.last_name}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span className={`badge ${user.role === 'admin' ? 'badge-purple' : user.role === 'team_leader' ? 'badge-blue' : 'badge-gray'}`}>
                            {user.role}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {user.position || '—'}
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          {user.isOnline ? (
                            <span
                              className="badge badge-green"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}
                              title="Logged in and active now"
                            >
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 5px #10b981' }} />
                              Online
                            </span>
                          ) : (
                            <span
                              className="badge badge-gray"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                              title={user.lastActive ? `Last active: ${new Date(user.lastActive).toLocaleString()}` : 'Never active'}
                            >
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#64748b' }} />
                              Offline <span style={{ fontSize: '0.7rem', opacity: 0.75 }}>({formatLastActive(user.lastActive, false)})</span>
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span className={`badge ${user.isActive !== false ? 'badge-blue' : 'badge-red'}`}>
                            {user.isActive !== false ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 1.25rem', textAlign: 'right' }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/members')}>
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Department Modal */}
      {isAddModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Add New Department</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsAddModalOpen(false)}>✕</button>
            </div>

            {errorMessage && <div className="alert-error">{errorMessage}</div>}

            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Department Name *</label>
                <input
                  type="text"
                  required
                  className="input"
                  placeholder="e.g. Engineering, Sales, HR"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Description (optional)</label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Brief description of this department..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Creating...' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Department Modal */}
      {isEditModalOpen && editingDept && (
        <div className="modal-backdrop" onClick={() => setIsEditModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Edit Department</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsEditModalOpen(false)}>✕</button>
            </div>

            {errorMessage && <div className="alert-error">{errorMessage}</div>}

            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Department Name *</label>
                <input
                  type="text"
                  required
                  className="input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea
                  className="input"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
