import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/Layout/AdminLayout';
import userService from '../../services/userService';
import groupService from '../../services/groupService';
import { Icon, getAvatarColor, getInitials } from '../../components/Layout/Sidebar';

export default function MembersPage() {
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fetchError, setFetchError] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    password: '',
    role: 'user',
    department: 'General',
    position: '',
    phone: '',
    group: '',
  });

  useEffect(() => {
    fetchData();
    if (searchParams.get('action') === 'add') {
      setIsAddModalOpen(true);
    }
  }, []);

  async function fetchData() {
    setLoading(true);
    setFetchError('');
    try {
      const [uRes, gRes, dRes] = await Promise.allSettled([
        userService.getAll(),
        groupService.getAll(),
        userService.getDepartments(),
      ]);

      if (uRes.status === 'fulfilled') {
        const usersData = uRes.value.users || uRes.value || [];
        console.log('[MembersPage] Users loaded:', usersData.length);
        setUsers(usersData);
      } else {
        console.error('[MembersPage] Failed to load users:', uRes.reason);
        setFetchError(uRes.reason?.message || 'Failed to load members. Check your connection and permissions.');
      }
      if (gRes.status === 'fulfilled') {
        setGroups(gRes.value.groups || gRes.value || []);
      }
      if (dRes.status === 'fulfilled') {
        // getDepartments returns Department objects [{_id, name, ...}]
        const rawDepts = dRes.value || [];
        // Normalize: could be strings (old) or objects (new)
        setDepartments(rawDepts.map((d) => (typeof d === 'string' ? { name: d } : d)));
      }
    } catch (err) {
      console.error('Error fetching members data:', err);
      setFetchError(err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  }

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const fullName = `${u.first_name || ''} ${u.last_name || ''}`.toLowerCase();
    const matchesSearch =
      fullName.includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      (u.user_name || u.username)?.toLowerCase().includes(search.toLowerCase()) ||
      u._id?.includes(search);

    const matchesDept = selectedDept === 'all' || u.department === selectedDept;
    const matchesRole = selectedRole === 'all' || u.role === selectedRole;
    const matchesStatus =
      selectedStatus === 'all' ||
      (selectedStatus === 'online' && Boolean(u.isOnline)) ||
      (selectedStatus === 'offline' && !u.isOnline) ||
      (selectedStatus === 'active' && u.isActive !== false) ||
      (selectedStatus === 'inactive' && u.isActive === false);

    return matchesSearch && matchesDept && matchesRole && matchesStatus;
  });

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

  // Handle toggle active
  async function handleToggleActive(user) {
    try {
      const res = await userService.toggleActive(user._id);
      setUsers((prev) =>
        prev.map((u) =>
          u._id === user._id
            ? {
                ...u,
                isActive: res?.isActive !== undefined ? res.isActive : !u.isActive,
                isOnline: res?.isOnline !== undefined ? res.isOnline : (u.isActive ? false : u.isOnline),
              }
            : u
        )
      );
    } catch (err) {
      alert(err.message || 'Failed to toggle member account status');
    }
  }

  // Handle Delete
  async function handleDelete(user) {
    if (!window.confirm(`Are you sure you want to delete ${user.first_name} ${user.last_name}?`)) return;
    try {
      await userService.delete(user._id);
      setUsers((prev) => prev.filter((u) => u._id !== user._id));
    } catch (err) {
      alert(err.message || 'Failed to delete member');
    }
  }

  // Open Edit Modal
  function handleOpenEdit(user) {
    setSelectedUser(user);
    setFormData({
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      username: user.user_name || user.username || '',
      email: user.email || '',
      password: '',
      role: user.role || 'user',
      department: user.department || '',
      position: user.position || '',
      phone: user.phone || '',
      group: user.group?._id || user.group || '',
    });

    setErrorMessage('');
    setIsEditModalOpen(true);
  }

  // Open Details Modal
  function handleOpenDetails(user) {
    setSelectedUser(user);
    setIsDetailsModalOpen(true);
  }

  // Submit Add Member
  async function handleAddSubmit(e) {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage('');
    try {
      const payload = { ...formData };
      if (!payload.group) delete payload.group;
      const res = await userService.create(payload);
      const newUser = res.user || res;
      setUsers((prev) => [newUser, ...prev]);
      setIsAddModalOpen(false);
      resetForm();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to add member');
    } finally {
      setActionLoading(false);
    }
  }

  // Submit Edit Member
  async function handleEditSubmit(e) {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage('');
    try {
      const payload = { ...formData };
      if (!payload.password) delete payload.password;
      if (!payload.group) payload.group = null;
      const res = await userService.update(selectedUser._id, payload);
      const updatedUser = res.user || res;
      setUsers((prev) => prev.map((u) => (u._id === selectedUser._id ? { ...u, ...updatedUser } : u)));
      setIsEditModalOpen(false);
      resetForm();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update member');
    } finally {
      setActionLoading(false);
    }
  }

  function resetForm() {
    setFormData({
      first_name: '',
      last_name: '',
      username: '',
      email: '',
      password: '',
      role: 'user',
      department: 'General',
      position: '',
      phone: '',
      group: '',
    });
    setSelectedUser(null);
    setErrorMessage('');
  }

  return (
    <AdminLayout title="Member Management" subtitle="View, filter, manage status, and assign organization members">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Header Controls Bar */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
            {/* Search Input */}
            <div style={{ flex: '1 1 260px', position: 'relative' }}>
              <input
                type="text"
                className="input"
                placeholder="Search by name, email, username, or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Filters */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              <select
                className="input"
                style={{ width: 'auto' }}
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d._id || d.name} value={d.name}>{d.name}</option>
                ))}
              </select>

              <select
                className="input"
                style={{ width: 'auto' }}
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="team_leader">Team Leader</option>
                <option value="user">Member</option>
              </select>

              <select
                className="input"
                style={{ width: 'auto' }}
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="all">All Members</option>
                <option value="online">Online Now</option>
                <option value="offline">Offline</option>
                <option value="active">Active Accounts</option>
                <option value="inactive">Suspended Accounts</option>
              </select>

              <button
                className="btn btn-primary"
                onClick={() => {
                  resetForm();
                  setIsAddModalOpen(true);
                }}
              >
                <Icon name="users" size={16} /> Add Member
              </button>
            </div>
          </div>
        </div>

        {/* Member Table Card */}
        <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              Showing {filteredUsers.length} of {users.length} members
            </span>
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '260px' }}>
              <div className="spinner" style={{ width: 32, height: 32, border: '3px solid var(--surface-border)', borderTopColor: 'var(--brand-500)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            </div>
          ) : fetchError ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>⚠️</div>
              <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--accent-rose)' }}>Failed to load members</p>
              <p style={{ fontSize: '0.8rem', marginTop: '0.25rem', marginBottom: '1rem' }}>{fetchError}</p>
              <button className="btn btn-primary btn-sm" onClick={fetchData}>Retry</button>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
              <p style={{ fontSize: '1rem', fontWeight: 600 }}>{users.length === 0 ? 'No members yet' : 'No members found'}</p>
              <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>{users.length === 0 ? 'Click "Add Member" to create your first member.' : 'Try adjusting your search or filters'}</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--surface-card2)', textAlign: 'left', borderBottom: '1px solid var(--surface-border)' }}>
                    <th style={{ padding: '0.875rem 1.25rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Member</th>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Role</th>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Department</th>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Team Group</th>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Activity</th>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Account</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => {
                    const groupObj = groups.find((g) => g._id === (user.group?._id || user.group));
                    return (
                      <tr key={user._id} className="member-row" style={{ borderBottom: '1px solid var(--surface-border)' }}>
                        {/* Member Details */}
                        <td style={{ padding: '0.875rem 1.25rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ position: 'relative' }}>
                              <div
                                className="avatar avatar-md member-avatar-hover"
                                style={{ background: getAvatarColor(`${user.first_name}${user.last_name}`) }}
                              >
                                {getInitials(user)}
                              </div>
                              <span
                                title={user.isOnline ? 'Online now' : `Offline (Last active: ${formatLastActive(user.lastActive, false)})`}
                                style={{
                                  position: 'absolute',
                                  bottom: 0,
                                  right: 0,
                                  width: 10,
                                  height: 10,
                                  borderRadius: '50%',
                                  backgroundColor: user.isOnline ? '#10b981' : '#64748b',
                                  border: '2px solid var(--surface-card, #1e293b)',
                                  boxShadow: user.isOnline ? '0 0 6px rgba(16, 185, 129, 0.7)' : 'none',
                                }}
                              />
                            </div>
                            <div className="member-profile-cell" onClick={() => handleOpenDetails(user)}>
                              <div
                                className="member-name"
                                style={{ cursor: 'pointer' }}
                              >
                                {user.first_name} {user.last_name}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                @{user.user_name || user.username} • {user.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Role Badge */}
                        <td style={{ padding: '0.875rem 1rem' }}>
                          <span className={`badge ${user.role === 'admin' ? 'badge-purple' : user.role === 'team_leader' ? 'badge-blue' : 'badge-gray'}`}>
                            {user.role === 'admin' ? 'Admin' : user.role === 'team_leader' ? 'Team Leader' : 'Member'}
                          </span>
                        </td>

                        {/* Department */}
                        <td style={{ padding: '0.875rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {user.department || 'General'}
                        </td>

                        {/* Team Group */}
                        <td style={{ padding: '0.875rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {groupObj ? (
                            <span className="badge badge-purple" style={{ fontSize: '0.72rem' }}>{groupObj.name}</span>
                          ) : (user.group && typeof user.group === 'object' && user.group.name) ? (
                            <span className="badge badge-purple" style={{ fontSize: '0.72rem' }}>{user.group.name}</span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Unassigned</span>
                          )}
                        </td>

                        {/* Activity / Online Status */}
                        <td style={{ padding: '0.875rem 1rem' }}>
                          {user.isOnline ? (
                            <span
                              className="badge badge-green"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}
                              title="Logged in and active now"
                            >
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981' }} />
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

                        {/* Account Status Toggle Button */}
                        <td style={{ padding: '0.875rem 1rem' }}>
                          <button
                            onClick={() => handleToggleActive(user)}
                            className={`badge ${user.isActive !== false ? 'badge-blue' : 'badge-red'}`}
                            style={{ cursor: 'pointer', border: 'none' }}
                            title={user.isActive !== false ? 'Account active (click to suspend)' : 'Account suspended (click to activate)'}
                          >
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: user.isActive !== false ? '#3b82f6' : '#ef4444', display: 'inline-block', marginRight: 4 }} />
                            {user.isActive !== false ? 'Active' : 'Suspended'}
                          </button>
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '0.875rem 1.25rem', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleOpenDetails(user)}
                              title="View Details"
                            >
                              Details
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleOpenEdit(user)}
                              title="Edit Member"
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(user)}
                              title="Delete Member"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Member Modal */}
      {isAddModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Add New Member</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsAddModalOpen(false)}>✕</button>
            </div>

            {errorMessage && (
              <div className="alert-error">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">First Name *</label>
                  <input
                    type="text"
                    required
                    className="input"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Last Name *</label>
                  <input
                    type="text"
                    required
                    className="input"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Username *</label>
                  <input
                    type="text"
                    required
                    className="input"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Email Address *</label>
                  <input
                    type="email"
                    required
                    className="input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Password *</label>
                <input
                  type="password"
                  required
                  className="input"
                  placeholder="Min 6 characters"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Role</label>
                  <select
                    className="input"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  >
                    <option value="user">Member</option>
                    <option value="team_leader">Team Leader</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="label">Department</label>
                  <select
                    className="input"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option value="">No Department</option>
                    {departments.map((d) => (
                      <option key={d._id || d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Position / Title</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. Senior Frontend Dev"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. +1 555-0199"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Assign to Group / Team</label>
                <select
                  className="input"
                  value={formData.group}
                  onChange={(e) => setFormData({ ...formData, group: e.target.value })}
                >
                  <option value="">No Group</option>
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>{g.name} ({g.department || 'General'})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Creating...' : 'Create Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {isEditModalOpen && selectedUser && (
        <div className="modal-backdrop" onClick={() => setIsEditModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Edit Member Details</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsEditModalOpen(false)}>✕</button>
            </div>

            {errorMessage && (
              <div className="alert-error">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">First Name *</label>
                  <input
                    type="text"
                    required
                    className="input"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Last Name *</label>
                  <input
                    type="text"
                    required
                    className="input"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Username *</label>
                  <input
                    type="text"
                    required
                    className="input"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Email Address *</label>
                  <input
                    type="email"
                    required
                    className="input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">New Password (leave blank to keep current)</label>
                <input
                  type="password"
                  className="input"
                  placeholder="Optional new password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Role</label>
                  <select
                    className="input"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  >
                    <option value="user">Member</option>
                    <option value="team_leader">Team Leader</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="label">Department</label>
                  <select
                    className="input"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option value="">No Department</option>
                    {departments.map((d) => (
                      <option key={d._id || d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Position / Title</label>
                  <input
                    type="text"
                    className="input"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input
                    type="text"
                    className="input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Assign to Group / Team</label>
                <select
                  className="input"
                  value={formData.group}
                  onChange={(e) => setFormData({ ...formData, group: e.target.value })}
                >
                  <option value="">No Group</option>
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>{g.name} ({g.department || 'General'})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Details Modal */}
      {isDetailsModalOpen && selectedUser && (
        <div className="modal-backdrop" onClick={() => setIsDetailsModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Member Profile</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsDetailsModalOpen(false)}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: '1.5rem' }}>
              <div
                className="avatar avatar-lg"
                style={{ width: 64, height: 64, fontSize: '1.4rem', marginBottom: '0.75rem', background: getAvatarColor(`${selectedUser.first_name}${selectedUser.last_name}`) }}
              >
                {getInitials(selectedUser)}
              </div>
              <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {selectedUser.first_name} {selectedUser.last_name}
              </h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>@{selectedUser.user_name || selectedUser.username}</p>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <span className={`badge ${selectedUser.role === 'admin' ? 'badge-purple' : selectedUser.role === 'team_leader' ? 'badge-blue' : 'badge-gray'}`}>
                  {selectedUser.role}
                </span>
                {selectedUser.isOnline ? (
                  <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 5px #10b981' }} />
                    Online Now
                  </span>
                ) : (
                  <span className="badge badge-gray" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#64748b' }} />
                    Offline ({formatLastActive(selectedUser.lastActive, false)})
                  </span>
                )}
                <span className={`badge ${selectedUser.isActive !== false ? 'badge-blue' : 'badge-red'}`}>
                  {selectedUser.isActive !== false ? 'Account Active' : 'Account Suspended'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', background: 'var(--surface-card2)', padding: '1rem', borderRadius: 8, border: '1px solid var(--surface-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Email:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{selectedUser.email}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Department:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{selectedUser.department || 'General'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Position:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{selectedUser.position || 'Not specified'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Phone:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{selectedUser.phone || 'Not specified'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Last Active:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                  {selectedUser.isOnline ? 'Active right now' : selectedUser.lastActive ? `${new Date(selectedUser.lastActive).toLocaleString()} (${formatLastActive(selectedUser.lastActive, false)})` : 'Never'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>User ID:</span>
                <span style={{ color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '0.75rem' }}>{selectedUser._id}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
              <button className="btn btn-secondary" onClick={() => setIsDetailsModalOpen(false)}>Close</button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setIsDetailsModalOpen(false);
                  handleOpenEdit(selectedUser);
                }}
              >
                Edit Details
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
