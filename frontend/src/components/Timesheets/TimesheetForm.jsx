import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { timesheetsApi, jobsApi } from '../../utils/api';
import { useToast } from '../common/Toast';

const INITIAL = {
  job_id: '',
  date: new Date().toISOString().split('T')[0],
  hours_worked: '',
  break_minutes: '0',
  notes: '',
};

export default function TimesheetForm({ editData, onSaved, onCancel }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [form, setForm] = useState(() => editData ? {
    job_id: editData.job_id || '',
    date: editData.date || INITIAL.date,
    hours_worked: editData.hours_worked || '',
    break_minutes: editData.break_minutes ?? '0',
    notes: editData.notes || '',
  } : INITIAL);

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [myJobs, setMyJobs] = useState([]);

  const isEdit = !!editData;

  useEffect(() => {
    jobsApi.myJobs()
      .then(({ data }) => {
        setMyJobs(data.filter((j) => j.status !== 'completed'));
        const preselect = searchParams.get('job_id');
        if (preselect && !isEdit) setForm((f) => ({ ...f, job_id: preselect }));
      })
      .catch(() => {});
  }, []);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validate() {
    const errs = {};
    if (!form.date) errs.date = 'Date is required';
    if (!form.hours_worked || parseFloat(form.hours_worked) <= 0) errs.hours_worked = 'Enter valid hours (> 0)';
    if (parseFloat(form.hours_worked) > 24) errs.hours_worked = 'Hours cannot exceed 24';
    return errs;
  }

  async function save(submit = false) {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    const payload = {
      job_id: form.job_id || null,
      date: form.date,
      hours_worked: parseFloat(form.hours_worked),
      break_minutes: parseInt(form.break_minutes) || 0,
      notes: form.notes.trim() || null,
    };

    submit ? setSubmitting(true) : setSaving(true);
    try {
      let result;
      if (isEdit) {
        const { data } = await timesheetsApi.update(editData.id, payload);
        result = data;
        if (submit) {
          const { data: submitted } = await timesheetsApi.submit(result.id);
          result = submitted;
        }
      } else {
        const { data } = await timesheetsApi.create(payload);
        result = data;
        if (submit) {
          const { data: submitted } = await timesheetsApi.submit(result.id);
          result = submitted;
        }
      }

      toast.success(submit ? 'Timesheet submitted for approval!' : isEdit ? 'Timesheet saved' : 'Timesheet entry created');

      if (onSaved) { onSaved(result); return; }
      navigate('/timesheets');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save timesheet');
    } finally {
      setSaving(false);
      setSubmitting(false);
    }
  }

  const netHours = form.hours_worked
    ? Math.max(0, parseFloat(form.hours_worked) - (parseInt(form.break_minutes) || 0) / 60)
    : null;

  return (
    <div className="card" style={{ maxWidth: 560 }}>
      <div className="card-header">
        <h3 style={{ margin: 0 }}>{isEdit ? 'Edit Timesheet Entry' : 'Log Work Hours'}</h3>
      </div>

      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="form-group">
          <label className="form-label">Linked Job</label>
          <select className="form-select" value={form.job_id} onChange={(e) => set('job_id', e.target.value)}>
            <option value="">— General / No specific job —</option>
            {myJobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>
          <span className="form-hint">Link to an assigned job, or leave blank for general work.</span>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label required">Work Date</label>
            <input
              type="date"
              className={`form-input ${errors.date ? 'error' : ''}`}
              value={form.date}
              onChange={(e) => set('date', e.target.value)}
              max={new Date().toISOString().split('T')[0]}
            />
            {errors.date && <span className="form-error">{errors.date}</span>}
          </div>

          <div className="form-group">
            <label className="form-label required">Hours Worked</label>
            <input
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              className={`form-input ${errors.hours_worked ? 'error' : ''}`}
              value={form.hours_worked}
              onChange={(e) => set('hours_worked', e.target.value)}
              placeholder="e.g. 7.5"
            />
            {errors.hours_worked && <span className="form-error">{errors.hours_worked}</span>}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Break Deduction (minutes)</label>
          <select className="form-select" value={form.break_minutes} onChange={(e) => set('break_minutes', e.target.value)}>
            <option value="0">No break</option>
            <option value="15">15 minutes</option>
            <option value="30">30 minutes</option>
            <option value="45">45 minutes</option>
            <option value="60">60 minutes (1 hour)</option>
          </select>
        </div>

        {netHours !== null && (
          <div style={{
            padding: '12px 16px',
            background: 'var(--green-50)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--green-200)',
            display: 'flex',
            justifyContent: 'space-between',
          }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--green-800)' }}>Net billable hours</span>
            <strong style={{ color: 'var(--green-800)' }}>{netHours.toFixed(2)}h</strong>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Notes</label>
          <textarea
            className="form-textarea"
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="Describe the work completed, any issues encountered, materials used, etc."
            rows={4}
          />
        </div>
      </div>

      <div className="card-footer" style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary" onClick={onCancel || (() => navigate('/timesheets'))}>
          Cancel
        </button>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-outline" onClick={() => save(false)} disabled={saving || submitting}>
            {saving ? <><span className="spinner spinner-sm" /> Saving...</> : 'Save as Draft'}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => save(true)} disabled={saving || submitting}>
            {submitting ? <><span className="spinner spinner-sm" /> Submitting...</> : 'Submit for Approval'}
          </button>
        </div>
      </div>
    </div>
  );
}
