import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/Layout/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import announcementService from '../../services/announcementService';
import userService from '../../services/userService';
import { Icon, getAvatarColor, getInitials } from '../../components/Layout/Sidebar';

export default function AnnouncementsPage() {
  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';
  const [searchParams] = useSearchParams();
  const [announcements, setAnnouncements] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [deptFilter, setDeptFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Modals
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Form
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    department: 'all',
    priority: 'normal',
    isPinned: false,
  });

  useEffect(() => {
    fetchData();
    if (searchParams.get('action') === 'new' && isAdmin) {
      setIsPostModalOpen(true);
    }
  }, [isAdmin]);

  async function fetchData() {
    setLoading(true);
    try {
      const [aRes, dRes] = await Promise.allSettled([
        announcementService.getAll(),
        userService.getDepartments(),
      ]);

      if (aRes.status === 'fulfilled') {
        const rawAnnouncements = aRes.value.announcements || aRes.value || [];
        setAnnouncements(Array.isArray(rawAnnouncements) ? rawAnnouncements : []);
      }
      if (dRes.status === 'fulfilled') {
        const rawDepts = dRes.value.departments || dRes.value || [];
        // Normalize: handle both string array and object array [{ _id, name }]
        const normalized = (Array.isArray(rawDepts) ? rawDepts : []).map((d) =>
          typeof d === 'string' ? { name: d } : d
        );
        setDepartments(normalized);
      }
    } catch (err) {
      console.error('Error fetching announcements:', err);
    } finally {
      setLoading(false);
    }
  }

  // Filtered announcements
  const filteredAnnouncements = announcements.filter((a) => {
    const contentText = a.content || a.message || '';
    const deptValue = a.department || a.targetDepartment || 'all';
    const matchesSearch =
      a.title?.toLowerCase().includes(search.toLowerCase()) ||
      contentText.toLowerCase().includes(search.toLowerCase());
    const matchesDept = deptFilter === 'all' || deptValue === deptFilter || deptValue === 'all';
    const matchesPriority = priorityFilter === 'all' || a.priority === priorityFilter;

    return matchesSearch && matchesDept && matchesPriority;
  });

  // Post Announcement
  async function handlePost(e) {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage('');
    try {
      const payload = {
        title: formData.title,
        message: formData.content,
        content: formData.content,
        targetDepartment: formData.department === 'all' ? null : formData.department,
        department: formData.department,
        priority: formData.priority,
        isPinned: formData.isPinned,
      };
      const res = await announcementService.create(payload);
      const newAnn = res.announcement || res;
      setAnnouncements((prev) => [newAnn, ...prev]);
      setIsPostModalOpen(false);
      resetForm();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to post announcement');
    } finally {
      setActionLoading(false);
    }
  }

  // Toggle Pin
  async function handleTogglePin(annId) {
    try {
      const res = await announcementService.togglePin(annId);
      const updated = res.announcement || res;
      setAnnouncements((prev) =>
        prev.map((a) => (a._id === annId ? { ...a, isPinned: !a.isPinned } : a))
      );
    } catch (err) {
      alert(err.message || 'Failed to toggle pin status');
    }
  }

  // Delete Announcement
  async function handleDelete(annId) {
    if (!window.confirm('Are you sure you want to delete this announcement?')) return;
    try {
      await announcementService.delete(annId);
      setAnnouncements((prev) => prev.filter((a) => a._id !== annId));
    } catch (err) {
      alert(err.message || 'Failed to delete announcement');
    }
  }

  function resetForm() {
    setFormData({
      title: '',
      content: '',
      department: 'all',
      priority: 'normal',
      isPinned: false,
    });
    setErrorMessage('');
  }

  return (
    <AdminLayout
      title="Announcements & Broadcasts"
      subtitle="Publish and view organization-wide notices and department updates"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Controls Bar */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ flex: '1 1 240px' }}>
              <input
                type="text"
                className="input"
                placeholder="Search announcements..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              <select
                className="input"
                style={{ width: 'auto' }}
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
              >
                <option value="all">All Departments / Org-wide</option>
                {departments.map((d) => (
                  <option key={d._id || d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                className="input"
                style={{ width: 'auto' }}
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="all">All Priorities</option>
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>

              {isAdmin && (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    resetForm();
                    setIsPostModalOpen(true);
                  }}
                >
                  <Icon name="megaphone" size={16} /> Post Announcement
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Announcements Feed */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
            <div className="spinner" style={{ width: 32, height: 32, border: '3px solid var(--surface-border)', borderTopColor: 'var(--brand-500)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
            No announcements found.{isAdmin && ' Click "Post Announcement" to broadcast news to your team.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredAnnouncements.map((ann) => {
              const authorObj = ann.author || ann.createdBy;
              const authorName =
                typeof authorObj === 'object' && authorObj?.first_name
                  ? `${authorObj.first_name} ${authorObj.last_name || ''}`.trim()
                  : typeof authorObj === 'string'
                  ? 'Admin'
                  : 'Management';

              const deptLabel =
                ann.department === 'all' || !ann.targetDepartment
                  ? 'All Staff'
                  : ann.department || ann.targetDepartment;

              return (
                <div
                  key={ann._id}
                  className="card card-hover"
                  style={{
                    padding: '1.25rem',
                    border: ann.isPinned ? '1px solid rgba(99,102,241,0.5)' : '1px solid var(--surface-border)',
                    background: ann.isPinned ? 'linear-gradient(180deg, rgba(99,102,241,0.06) 0%, var(--surface-card) 100%)' : 'var(--surface-card)',
                  }}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        {ann.isPinned && (
                          <span style={{ color: 'var(--brand-400)', fontSize: '0.9rem', fontWeight: 700 }} title="Pinned Announcement">
                            📌 PINNED
                          </span>
                        )}
                        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {ann.title}
                        </h3>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <span>Posted by {authorName}</span>
                        <span>•</span>
                        <span>{new Date(ann.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        <span>•</span>
                        <span className="badge badge-purple" style={{ fontSize: '0.68rem' }}>
                          {deptLabel}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className={`badge ${ann.priority === 'urgent' ? 'badge-red' : ann.priority === 'important' ? 'badge-amber' : 'badge-blue'}`}>
                        {ann.priority || 'normal'}
                      </span>
                      {isAdmin && (
                        <>
                          <button
                            className={`btn btn-sm ${ann.isPinned ? 'btn-primary' : 'btn-ghost'}`}
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.72rem' }}
                            onClick={() => handleTogglePin(ann._id)}
                            title="Toggle Pin Status"
                          >
                            {ann.isPinned ? 'Unpin' : 'Pin'}
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.72rem', color: 'var(--accent-rose)' }}
                            onClick={() => handleDelete(ann._id)}
                            title="Delete Announcement"
                          >
                            ✕
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div style={{ marginTop: '1rem', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                    {ann.content || ann.message}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Post Modal */}
      {isPostModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsPostModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Broadcast Announcement</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsPostModalOpen(false)}>✕</button>
            </div>

            {errorMessage && (
              <div className="alert-error">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handlePost} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="label">Announcement Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Q3 Company Townhall & Product Roadmap Update"
                  className="input"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Message Content *</label>
                <textarea
                  rows={5}
                  required
                  placeholder="Write the full announcement text here..."
                  className="input"
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="label">Target Audience</label>
                  <select
                    className="input"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option value="all">Entire Company (All Employees)</option>
                    {departments.map((d) => (
                      <option key={d._id || d.name} value={d.name}>
                        {d.name} Department
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Priority Level</label>
                  <select
                    className="input"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  >
                    <option value="normal">Normal</option>
                    <option value="important">Important</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.25rem' }}>
                <input
                  type="checkbox"
                  id="isPinned"
                  checked={formData.isPinned}
                  onChange={(e) => setFormData({ ...formData, isPinned: e.target.checked })}
                  style={{ width: 16, height: 16, accentColor: 'var(--brand-500)', cursor: 'pointer' }}
                />
                <label htmlFor="isPinned" style={{ fontSize: '0.85rem', color: 'var(--text-primary)', cursor: 'pointer' }}>
                  Pin this announcement to the top of everyone's feed
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsPostModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
