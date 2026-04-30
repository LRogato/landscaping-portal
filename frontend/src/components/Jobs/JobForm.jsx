import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { jobsApi, usersApi } from '../../utils/api';
import { useToast } from '../common/Toast';
import LoadingSpinner from '../common/LoadingSpinner';

const INITIAL = {
  title: '', location: '', date: '', estimated_hours: '',
  description: '', status: 'open', priority: 'medium', assigned_to: '',
};

export default function JobForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    usersApi.list().then(({ data }) =>
      setEmployees(data.filter((u) => u.role === 'employee' && u.active))
    ).catch(() => {});

    if (isEdit) {
      jobsApi.get(id).then(({ data }) => {
        setForm({
          title: data.title || '',
          location: data.location || '',
          date: data.date || '',
          estimated_hours: data.estimated_hours || '',
          description: data.description || '',
          status: data.status || 'open',
          priority: data.priority || 'medium',
          assigned_to: data.assigned_to || '',
        });
      }).catch(() => {
        toast.error('Failed to load job');
        navigate('/jobs');
      }).finally(() => setLoading(false));
    }
  }, [id]);

  function validate() {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Job title is required';
    if (!form.location.trim()) errs.location = 'Location is required';
    if (!form.date) errs.date = 'Date is required';
    if (!form.estimated_hours || parseFloat(form.estimated_hours) <= 0) {
      errs.estimated_hours = 'Enter a valid number of hours';
    }
    return errs;
  }

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSaving(true);
    const payload = {
      ...form,
      estimated_hours: parseFloat(form.estimated_hours),
      assigned_to: form.assigned_to ? parseInt(form.assigned_to) : null,
    };

    try {
      if (isEdit) {
        await jobsApi.update(id, payload);
        toast.success('Job updated successfully');
      } else {
        const { data } = await jobsApi.create(payload);
        toast.success('Job posted successfully');
        navigate(`/jobs/${data.id}`);
        return;
      }
      navigate(`/jobs/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save job');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <div className="page" style={{ maxWidth: 700 }}>
      <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }}>
        ← Back
      </button>

      <div className="card">
        <div className="card-header">
          <h2 style={{ margin: 0 }}>{isEdit ? 'Edit Job' : 'Post New Job'}</h2>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="form-group">
              <label className="form-label required">Job Title</label>
              <input
                className={`form-input ${errors.title ? 'error' : ''}`}
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder="e.g. Lawn Mowing & Edging - Riverside Estates"
              />
              {errors.title && <span className="form-error">{errors.title}</span>}
            </div>

            <div className="form-group">
              <label className="form-label required">Location / Address</label>
              <input
                className={`form-input ${errors.location ? 'error' : ''}`}
                value={form.location}
                onChange={(e) => set('location', e.target.value)}
                placeholder="e.g. 142 Riverside Drive, Springfield"
              />
              {errors.location && <span className="form-error">{errors.location}</span>}
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label required">Scheduled Date</label>
                <input
                  type="date"
                  className={`form-input ${errors.date ? 'error' : ''}`}
                  value={form.date}
                  onChange={(e) => set('date', e.target.value)}
                />
                {errors.date && <span className="form-error">{errors.date}</span>}
              </div>
              <div className="form-group">
                <label className="form-label required">Estimated Hours</label>
                <input
                  type="number"
                  min="0.5"
                  max="24"
                  step="0.5"
                  className={`form-input ${errors.estimated_hours ? 'error' : ''}`}
                  value={form.estimated_hours}
                  onChange={(e) => set('estimated_hours', e.target.value)}
                  placeholder="e.g. 4"
                />
                {errors.estimated_hours && <span className="form-error">{errors.estimated_hours}</span>}
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => set('status', e.target.value)}>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => set('priority', e.target.value)}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Assign To Employee</label>
              <select className="form-select" value={form.assigned_to} onChange={(e) => set('assigned_to', e.target.value)}>
                <option value="">— Unassigned (open for claiming) —</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} — {emp.position}
                  </option>
                ))}
              </select>
              <span className="form-hint">Leave unassigned to let employees claim it from the job board.</span>
            </div>

            <div className="form-group">
              <label className="form-label">Description & Instructions</label>
              <textarea
                className="form-textarea"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Provide details about the work to be done, special instructions, access codes, materials needed, etc."
                rows={5}
              />
            </div>
          </div>

          <div className="card-footer" style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><span className="spinner spinner-sm" /> Saving...</> : isEdit ? 'Save Changes' : 'Post Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
