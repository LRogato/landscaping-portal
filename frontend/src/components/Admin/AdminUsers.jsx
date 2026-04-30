import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { usersApi } from '../../utils/api';
import { useToast } from '../common/Toast';
import Modal from '../common/Modal';
import { ConfirmModal } from '../common/Modal';
import LoadingSpinner from '../common/LoadingSpinner';

const AVATAR_COLORS = [
  '#1B5E20','#2E7D32','#388E3C','#558B2F','#33691E',
  '#1565C0','#0D47A1','#4527A0','#6A1B9A','#880E4F',
];

function getInitials(name = '') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function formatDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const EMPTY_FORM = {
  name: '', email: '', password: '', role: 'employee',
  phone: '', position: '', hire_date: '', avatar_color: AVATAR_COLORS[0],
};

function UserForm({ initial, onSaved, onCancel, saving }) {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const isEdit = !!initial?.id;

  function set(field, val) {
    setForm((f) => ({ ...f, [field]: val }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validate() {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    if (!isEdit && !form.password) errs.password = 'Password is required';
    if (!isEdit && form.password && form.password.length < 8) errs.password = 'Minimum 8 characters';
    return errs;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSaved(form);
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label required">Full Name</label>
          <input className={`form-input ${errors.name ? 'error' : ''}`} value={form.name}
            onChange={(e) => set('name', e.target.value)} placeholder="e.g. Jake Hartley" />
          {errors.name && <span className="form-error">{errors.name}</span>}
        </div>
        <div className="form-group">
          <label className="form-label required">Email</label>
          <input type="email" className={`form-input ${errors.email ? 'error' : ''}`} value={form.email}
            onChange={(e) => set('email', e.target.value)} placeholder="jake@greenscape.com" />
          {errors.email && <span className="form-error">{errors.email}</span>}
        </div>
      </div>

      {!isEdit && (
        <div className="form-group">
          <label className="form-label required">Password</label>
          <input type="password" className={`form-input ${errors.password ? 'error' : ''}`} value={form.password}
            onChange={(e) => set('password', e.target.value)} placeholder="Minimum 8 characters" />
          {errors.password && <span className="form-error">{errors.password}</span>}
        </div>
      )}

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Phone</label>
          <input className="form-input" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="555-0101" />
        </div>
        <div className="form-group">
          <label className="form-label">Role</label>
          <select className="form-select" value={form.role} onChange={(e) => set('role', e.target.value)}>
            <option value="employee">Employee</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Position / Title</label>
          <input className="form-input" value={form.position} onChange={(e) => set('position', e.target.value)}
            placeholder="e.g. Lead Landscaper" />
        </div>
        <div className="form-group">
          <label className="form-label">Hire Date</label>
          <input type="date" className="form-input" value={form.hire_date} onChange={(e) => set('hire_date', e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Avatar Color</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {AVATAR_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => set('avatar_color', c)}
              style={{
                width: 32, height: 32, borderRadius: '50%', background: c, border: 'none', cursor: 'pointer',
                outline: form.avatar_color === c ? `3px solid var(--gray-900)` : '3px solid transparent',
                outlineOffset: 2,
                transition: 'outline 0.1s',
              }}
              title={c}
            />
          ))}
          <div className="avatar avatar-sm" style={{ background: form.avatar_color, alignSelf: 'center', marginLeft: 8 }}>
            {getInitials(form.name || '?')}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8 }}>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? <><span className="spinner spinner-sm" /> Saving...</> : isEdit ? 'Save Changes' : 'Add Employee'}
        </button>
      </div>
    </form>
  );
}

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [deactivateId, setDeactivateId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await usersApi.list();
      setUsers(data);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  async function handleSave(form) {
    setSaving(true);
    try {
      if (editUser) {
        await usersApi.update(editUser.id, form);
        toast.success('Employee updated successfully');
        setEditUser(null);
      } else {
        await usersApi.create(form);
        toast.success('Employee added successfully');
        setShowAdd(false);
      }
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save employee');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate() {
    setDeactivating(true);
    try {
      await usersApi.deactivate(deactivateId);
      toast.success('Employee deactivated');
      setDeactivateId(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to deactivate');
    } finally {
      setDeactivating(false);
    }
  }

  const filtered = users.filter((u) => {
    const matchSearch = search === '' ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.position || '').toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const activeCount = users.filter((u) => u.active).length;
  const adminCount = users.filter((u) => u.role === 'admin').length;
  const employeeCount = users.filter((u) => u.role === 'employee' && u.active).length;

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="page-title">Team Management</h1>
            <p className="page-subtitle">{activeCount} active team members</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Add Employee</button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-value">{activeCount}</div>
          <div className="stat-label">Total Active</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{employeeCount}</div>
          <div className="stat-label">Employees</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{adminCount}</div>
          <div className="stat-label">Admins</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="text"
          className="form-input"
          placeholder="Search by name, email or position..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 300, flex: 1 }}
        />
        <div className="filters">
          {['all', 'employee', 'admin'].map((r) => (
            <button key={r} className={`filter-chip ${roleFilter === r ? 'active' : ''}`} onClick={() => setRoleFilter(r)}>
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* User cards */}
      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <h3>No employees found</h3>
            <p>Try a different search term or filter.</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
          {filtered.map((u) => (
            <div
              key={u.id}
              className="card"
              style={{ opacity: u.active ? 1 : 0.55 }}
            >
              <div style={{ padding: '16px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                  <div className="avatar avatar-lg" style={{ background: u.avatar_color || 'var(--green-700)' }}>
                    {getInitials(u.name)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{u.name}</span>
                      {!u.active && <span className="badge" style={{ background: 'var(--gray-200)', color: 'var(--gray-500)' }}>Inactive</span>}
                      {u.id === currentUser?.id && <span className="badge badge-admin">You</span>}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--gray-500)', marginBottom: 6 }}>
                      {u.email}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`badge badge-${u.role}`}>{u.role}</span>
                      {u.position && (
                        <span style={{
                          padding: '3px 8px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 500,
                          background: 'var(--gray-100)', color: 'var(--gray-600)',
                        }}>
                          {u.position}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <hr className="divider" style={{ margin: '12px 0' }} />

                <div style={{ display: 'flex', gap: 16, fontSize: '0.78rem', color: 'var(--gray-500)', marginBottom: 12 }}>
                  {u.phone && <span>📞 {u.phone}</span>}
                  {u.hire_date && <span>📅 Since {formatDate(u.hire_date)}</span>}
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setEditUser(u)} style={{ flex: 1 }}>
                    ✏️ Edit
                  </button>
                  {u.id !== currentUser?.id && u.active && (
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--red-500)' }}
                      onClick={() => setDeactivateId(u.id)}
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Employee">
        <UserForm onSaved={handleSave} onCancel={() => setShowAdd(false)} saving={saving} />
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editUser} onClose={() => setEditUser(null)} title="Edit Employee">
        {editUser && (
          <UserForm
            initial={editUser}
            onSaved={handleSave}
            onCancel={() => setEditUser(null)}
            saving={saving}
          />
        )}
      </Modal>

      <ConfirmModal
        open={!!deactivateId}
        onClose={() => setDeactivateId(null)}
        onConfirm={handleDeactivate}
        title="Deactivate Employee"
        message="Deactivate this employee? They will no longer be able to log in. This can be reversed by editing the account."
        confirmLabel="Deactivate"
        danger
        loading={deactivating}
      />
    </div>
  );
}
