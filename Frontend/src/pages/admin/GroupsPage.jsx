import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/Layout/AdminLayout';
import groupService from '../../services/groupService';
import userService from '../../services/userService';
import { Icon, getAvatarColor, getInitials } from '../../components/Layout/Sidebar';

export default function GroupsPage() {
  const [searchParams] = useSearchParams();
  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState(null);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [isAssignLeaderModalOpen, setIsAssignLeaderModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Form states
  const [groupFormData, setGroupFormData] = useState({
    name: '',
    description: '',
    department: 'Engineering',
    team_leader: '',
  });

  const [selectedUserIdToAdd, setSelectedUserIdToAdd] = useState('');
  const [selectedLeaderId, setSelectedLeaderId] = useState('');

  useEffect(() => {
    fetchData();
    if (searchParams.get('action') === 'create') {
      setIsCreateModalOpen(true);
    }
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [gRes, uRes, dRes] = await Promise.allSettled([
        groupService.getAll(),
        userService.getAll(),
        userService.getDepartments(),
      ]);

      if (gRes.status === 'fulfilled') {
        const fetchedGroups = gRes.value.groups || gRes.value || [];
        setGroups(fetchedGroups);
        // Always update selectedGroup with fresh data from server
        if (fetchedGroups.length > 0) {
          setSelectedGroup((prev) => {
            if (!prev) return fetchedGroups[0];
            const refreshed = fetchedGroups.find((g) => g._id === prev._id);
            return refreshed || fetchedGroups[0];
          });
        }
      }
      if (uRes.status === 'fulfilled') {
        setUsers(uRes.value.users || uRes.value || []);
      }
      if (dRes.status === 'fulfilled') {
        setDepartments(dRes.value.departments || dRes.value || []);
      }
    } catch (err) {
      console.error('Error fetching groups data:', err);
    } finally {
      setLoading(false);
    }
  }

  // Submit Create Group
  async function handleCreateGroup(e) {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage('');
    try {
      const payload = { ...groupFormData };
      if (!payload.team_leader) delete payload.team_leader;
      const res = await groupService.create(payload);
      const newGroup = res.group || res;
      setGroups((prev) => [newGroup, ...prev]);
      setSelectedGroup(newGroup);
      setIsCreateModalOpen(false);
      resetGroupForm();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to create group');
    } finally {
      setActionLoading(false);
    }
  }

  // Submit Edit Group
  async function handleEditGroup(e) {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage('');
    try {
      const payload = { ...groupFormData };
      if (!payload.team_leader) delete payload.team_leader;
      const res = await groupService.update(selectedGroup._id, payload);
      const updatedGroup = res.group || res;
      setGroups((prev) => prev.map((g) => (g._id === selectedGroup._id ? updatedGroup : g)));
      setSelectedGroup(updatedGroup);
      setIsEditModalOpen(false);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to update group');
    } finally {
      setActionLoading(false);
    }
  }

  // Delete Group
  async function handleDeleteGroup(groupId) {
    if (!window.confirm('Are you sure you want to delete this group? All member assignments will be cleared.')) return;
    try {
      await groupService.delete(groupId);
      setGroups((prev) => prev.filter((g) => g._id !== groupId));
      setSelectedGroup((prev) => (prev?._id === groupId ? (groups.filter((g) => g._id !== groupId)[0] || null) : prev));
    } catch (err) {
      alert(err.message || 'Failed to delete group');
    }
  }

  // Assign Team Leader
  async function handleAssignLeader(e) {
    e.preventDefault();
    if (!selectedGroup) return;
    setActionLoading(true);
    setErrorMessage('');
    try {
      const res = await groupService.assignTeamLeader(selectedGroup._id, selectedLeaderId);
      const updatedGroup = res.group || res;
      setGroups((prev) => prev.map((g) => (g._id === selectedGroup._id ? updatedGroup : g)));
      setSelectedGroup(updatedGroup);
      setIsAssignLeaderModalOpen(false);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to assign team leader');
    } finally {
      setActionLoading(false);
    }
  }

  // Add Member to Group
  async function handleAddMember(e) {
    e.preventDefault();
    if (!selectedGroup || !selectedUserIdToAdd) return;
    setActionLoading(true);
    setErrorMessage('');
    try {
      const res = await groupService.addMember(selectedGroup._id, selectedUserIdToAdd);
      console.log('[addMember] API response:', res);
      const updatedGroup = res.group || res;
      setGroups((prev) => prev.map((g) => (g._id === selectedGroup._id ? updatedGroup : g)));
      setSelectedGroup(updatedGroup);
      setIsAddMemberModalOpen(false);
      setSelectedUserIdToAdd('');
      // Force-refresh all groups from server to ensure UI is in sync
      await fetchData();
    } catch (err) {
      console.error('[addMember] Error:', err);
      setErrorMessage(err.message || 'Failed to add member to group');
    } finally {
      setActionLoading(false);
    }
  }

  // Remove Member from Group
  async function handleRemoveMember(userId) {
    if (!selectedGroup) return;
    if (!window.confirm('Remove this member from group?')) return;
    try {
      await groupService.removeMember(selectedGroup._id, userId);
      // removeMember returns {message, groupId} not a full group, so update state locally
      const updatedGroup = {
        ...selectedGroup,
        members: selectedGroup.members.filter((m) => (m._id || m) !== userId),
        // Also unset teamLeader if they were removed
        teamLeader: selectedGroup.teamLeader?._id === userId ? null : selectedGroup.teamLeader,
      };
      setGroups((prev) => prev.map((g) => (g._id === selectedGroup._id ? updatedGroup : g)));
      setSelectedGroup(updatedGroup);
    } catch (err) {
      alert(err.message || 'Failed to remove member');
    }
  }

  function openEditModal(group) {
    setGroupFormData({
      name: group.name || '',
      description: group.description || '',
      department: group.department || 'Engineering',
      team_leader: group.teamLeader?._id || group.teamLeader || '',
    });
    setErrorMessage('');
    setIsEditModalOpen(true);
  }

  function resetGroupForm() {
    setGroupFormData({
      name: '',
      description: '',
      department: 'Engineering',
      team_leader: '',
    });
    setErrorMessage('');
  }

  // Eligible users to add (not already in the selected group)
  const currentMemberIds = selectedGroup?.members?.map((m) => m._id || m) || [];
  const eligibleUsers = users.filter((u) => !currentMemberIds.includes(u._id));

  return (
    <AdminLayout title="Groups & Teams" subtitle="Organize members into structured teams and assign leadership">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Top bar with create group button */}
        <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Team Structure</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{groups.length} active teams configured</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => {
              resetGroupForm();
              setIsCreateModalOpen(true);
            }}
          >
            <Icon name="layers" size={16} /> Create New Group
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
            <div className="spinner" style={{ width: 32, height: 32, border: '3px solid var(--surface-border)', borderTopColor: 'var(--brand-500)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : groups.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(99,102,241,0.1)', color: 'var(--brand-400)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Icon name="layers" size={24} />
            </div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>No Groups Created</h4>
            <p style={{ fontSize: '0.85rem', marginTop: '0.25rem', maxWidth: '360px', margin: '0.25rem auto 1.25rem' }}>
              Start dividing employees into departments and project teams to assign leaders and delegate tasks.
            </p>
            <button className="btn btn-primary" onClick={() => setIsCreateModalOpen(true)}>
              Create First Group
            </button>
          </div>
        ) : (
          /* Two Column Layout: Left group selector, Right active group details */
          <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '1.25rem', alignItems: 'start' }}>
            {/* Left: Group List */}
            <div className="card" style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ padding: '0.5rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                All Groups ({groups.length})
              </div>
              {groups.map((g) => {
                const isSelected = selectedGroup?._id === g._id;
                return (
                  <div
                    key={g._id}
                    onClick={() => setSelectedGroup(g)}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: 8,
                      cursor: 'pointer',
                      background: isSelected ? 'var(--brand-500)' : 'var(--surface-card2)',
                      color: isSelected ? '#ffffff' : 'var(--text-primary)',
                      border: isSelected ? '1px solid var(--brand-400)' : '1px solid var(--surface-border)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{g.name}</span>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: 999,
                          background: isSelected ? 'rgba(255,255,255,0.2)' : 'var(--surface-border)',
                          color: isSelected ? '#ffffff' : 'var(--text-muted)',
                        }}
                      >
                        {g.members?.length || 0} members
                      </span>
                    </div>
                    <div style={{ fontSize: '0.75rem', marginTop: '0.35rem', opacity: isSelected ? 0.9 : 0.6 }}>
                      {g.department || 'General'} • Leader: {g.teamLeader ? `${g.teamLeader.first_name} ${g.teamLeader.last_name}` : 'None'}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Selected Group View & Member Management */}
            {selectedGroup && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Group Banner */}
                <div className="card" style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)' }}>{selectedGroup.name}</h2>
                        <span className="badge badge-purple">{selectedGroup.department || 'General'}</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                        {selectedGroup.description || 'No description provided for this group.'}
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(selectedGroup)}>
                        Edit Group
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeleteGroup(selectedGroup._id)}>
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Team Leader Card */}
                  <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'var(--surface-card2)', borderRadius: 10, border: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.85rem' }}>
                        ★
                      </div>
                      <div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Team Leader</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {selectedGroup.teamLeader
                            ? `${selectedGroup.teamLeader.first_name} ${selectedGroup.teamLeader.last_name} (${selectedGroup.teamLeader.email})`
                            : 'No Team Leader Assigned'}
                        </div>
                      </div>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setSelectedLeaderId(selectedGroup.teamLeader?._id || '');
                        setIsAssignLeaderModalOpen(true);
                      }}
                    >
                      {selectedGroup.teamLeader ? 'Change Leader' : 'Assign Leader'}
                    </button>
                  </div>
                </div>

                {/* Group Members List */}
                <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
                  <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                        Group Members ({selectedGroup.members?.length || 0})
                      </span>
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setSelectedUserIdToAdd('');
                        setErrorMessage('');
                        setIsAddMemberModalOpen(true);
                      }}
                    >
                      <Icon name="users" size={15} /> Add Member to Group
                    </button>
                  </div>

                  {(!selectedGroup.members || selectedGroup.members.length === 0) ? (
                    <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      No members assigned to this group yet. Click "Add Member to Group" to populate your team.
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ background: 'var(--surface-card2)', textAlign: 'left', borderBottom: '1px solid var(--surface-border)' }}>
                            <th style={{ padding: '0.75rem 1.25rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Member</th>
                            <th style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Role</th>
                            <th style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Department</th>
                            <th style={{ padding: '0.75rem 1.25rem', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedGroup.members.map((member) => (
                            <tr key={member._id} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                              <td style={{ padding: '0.75rem 1.25rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                  <div style={{ position: 'relative' }}>
                                    <div
                                      className="avatar avatar-sm"
                                      style={{ background: getAvatarColor(`${member.first_name}${member.last_name}`) }}
                                    >
                                      {getInitials(member)}
                                    </div>
                                    <span
                                      title={member.isOnline ? 'Online now' : 'Offline'}
                                      style={{
                                        position: 'absolute',
                                        bottom: -1,
                                        right: -1,
                                        width: 8,
                                        height: 8,
                                        borderRadius: '50%',
                                        backgroundColor: member.isOnline ? '#10b981' : '#64748b',
                                        border: '1.5px solid var(--surface-card, #1e293b)',
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                                      {member.first_name} {member.last_name}
                                    </div>
                                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                      {member.email}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td style={{ padding: '0.75rem 1rem' }}>
                                <span className={`badge ${member.role === 'admin' ? 'badge-purple' : member.role === 'team_leader' ? 'badge-blue' : 'badge-gray'}`}>
                                  {member.role}
                                </span>
                              </td>
                              <td style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                {member.department || 'General'}
                              </td>
                              <td style={{ padding: '0.75rem 1.25rem', textAlign: 'right' }}>
                                <button
                                  className="btn btn-ghost btn-sm"
                                  style={{ color: 'var(--accent-rose)' }}
                                  onClick={() => handleRemoveMember(member._id)}
                                >
                                  Remove
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Group Modal */}
      {isCreateModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsCreateModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Create New Group</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsCreateModalOpen(false)}>✕</button>
            </div>

            {errorMessage && (
              <div className="alert-error">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleCreateGroup} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Group / Team Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Frontend Engineering, Alpha Squad"
                  className="input"
                  value={groupFormData.name}
                  onChange={(e) => setGroupFormData({ ...groupFormData, name: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  rows={3}
                  placeholder="Team responsibilities and scope..."
                  className="input"
                  value={groupFormData.description}
                  onChange={(e) => setGroupFormData({ ...groupFormData, description: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Department</label>
                <input
                  type="text"
                  placeholder="e.g. Engineering, Marketing, Operations"
                  className="input"
                  value={groupFormData.department}
                  onChange={(e) => setGroupFormData({ ...groupFormData, department: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Assign Team Leader (Optional)</label>
                <select
                  className="input"
                  value={groupFormData.team_leader}
                  onChange={(e) => setGroupFormData({ ...groupFormData, team_leader: e.target.value })}
                >
                  <option value="">No leader appointed yet</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.first_name} {u.last_name} ({u.role} - {u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreateModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Creating...' : 'Create Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Group Modal */}
      {isEditModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsEditModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Edit Group Info</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsEditModalOpen(false)}>✕</button>
            </div>

            {errorMessage && (
              <div className="alert-error">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleEditGroup} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Group Name *</label>
                <input
                  type="text"
                  required
                  className="input"
                  value={groupFormData.name}
                  onChange={(e) => setGroupFormData({ ...groupFormData, name: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  rows={3}
                  className="input"
                  value={groupFormData.description}
                  onChange={(e) => setGroupFormData({ ...groupFormData, description: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Department</label>
                <input
                  type="text"
                  className="input"
                  value={groupFormData.department}
                  onChange={(e) => setGroupFormData({ ...groupFormData, department: e.target.value })}
                />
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

      {/* Add Member Modal */}
      {isAddMemberModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsAddMemberModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Add Member to {selectedGroup.name}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsAddMemberModalOpen(false)}>✕</button>
            </div>

            {errorMessage && (
              <div className="alert-error">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleAddMember} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Select Member *</label>
                <select
                  required
                  className="input"
                  value={selectedUserIdToAdd}
                  onChange={(e) => setSelectedUserIdToAdd(e.target.value)}
                >
                  <option value="">-- Choose employee --</option>
                  {eligibleUsers.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.first_name} {u.last_name} ({u.email} - {u.department || 'General'})
                    </option>
                  ))}
                </select>
                {eligibleUsers.length === 0 && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                    All members in the system are already part of this group.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddMemberModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading || !selectedUserIdToAdd}>
                  {actionLoading ? 'Adding...' : 'Add to Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Leader Modal */}
      {isAssignLeaderModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsAssignLeaderModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Assign Team Leader</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsAssignLeaderModalOpen(false)}>✕</button>
            </div>

            {errorMessage && (
              <div className="alert-error">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleAssignLeader} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Select Team Leader *</label>
                <select
                  required
                  className="input"
                  value={selectedLeaderId}
                  onChange={(e) => setSelectedLeaderId(e.target.value)}
                >
                  <option value="">-- Choose employee to lead group --</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.first_name} {u.last_name} ({u.role} • {u.email})
                    </option>
                  ))}
                </select>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                  Assigning this user will elevate their capabilities to manage team tasks and view progress.
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAssignLeaderModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading || !selectedLeaderId}>
                  {actionLoading ? 'Assigning...' : 'Confirm Leader'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
