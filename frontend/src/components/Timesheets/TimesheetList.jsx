import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { timesheetsApi } from '../../utils/api';
import { useToast } from '../common/Toast';
import { ConfirmModal } from '../common/Modal';
import Modal from '../common/Modal';
import TimesheetForm from './TimesheetForm';
import LoadingSpinner from '../common/LoadingSpinner';

const STATUS_FILTERS = ['all', 'draft', 'submitted', 'approved', 'rejected'];

function formatDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status}</span>;
}

function getInitials(name = '') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function TimesheetList() {
  const toast = useToast();
  const [timesheets, setTimesheets] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showNew, setShowNew] = useState(false);
  const [editEntry, setEditEntry] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [submitId, setSubmitId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [tsRes, statsRes] = await Promise.all([
        timesheetsApi.list(),
        timesheetsApi.stats(),
      ]);
      setTimesheets(tsRes.data);
      setStats(statsRes.data);
    } catch {
      toast.error('Failed to load timesheets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function handleSubmit() {
    setSubmitting(true);
    try {
      await timesheetsApi.submit(submitId);
      toast.success('Timesheet submitted for approval!');
      setSubmitId(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await timesheetsApi.delete(deleteId);
      toast.success('Timesheet deleted');
      setDeleteId(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  }

  function handleSaved() {
    setShowNew(false);
    setEditEntry(null);
    fetchAll();
  }

  const filtered = filter === 'all' ? timesheets : timesheets.filter((t) => t.status === filter);

  const totalHours = filtered.reduce((s, t) => s + t.hours_worked, 0);

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="page-title">Timesheets</h1>
            <p className="page-subtitle">Track and submit your work hours</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowNew(true)}>+ Log Hours</button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24 }}>
          <div className="stat-card">
            <div className="stat-value">{Number(stats.hoursThisWeek).toFixed(1)}</div>
            <div className="stat-label">Hours This Week</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: stats.pendingCount > 0 ? 'var(--orange-500)' : undefined }}>
              {stats.pendingCount}
            </div>
            <div className="stat-label">Pending Approval</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--green-700)' }}>{stats.approvedCount}</div>
            <div className="stat-label">Approved Total</div>
          </div>
        </div>
      )}

      {/* Filter chips */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="filters">
          {STATUS_FILTERS.map((s) => {
            const count = s === 'all' ? timesheets.length : timesheets.filter((t) => t.status === s).length;
            return (
              <button key={s} className={`filter-chip ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
                {s} ({count})
              </button>
            );
          })}
        </div>
        {filtered.length > 0 && (
          <span style={{ fontSize: '0.82rem', color: 'var(--gray-500)' }}>
            {filtered.length} entries · {totalHours.toFixed(1)}h total
          </span>
        )}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">⏱</div>
            <h3>{filter === 'all' ? 'No timesheet entries' : `No ${filter} entries`}</h3>
            <p>{filter === 'all' ? 'Start logging your work hours.' : 'Try a different filter.'}</p>
            {filter === 'all' && (
              <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => setShowNew(true)}>
                Log Your First Hours
              </button>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((ts) => (
            <div
              key={ts.id}
              className="card"
              style={{ borderLeft: `4px solid ${ts.status === 'approved' ? 'var(--green-500)' : ts.status === 'rejected' ? 'var(--red-500)' : ts.status === 'submitted' ? 'var(--blue-500)' : 'var(--gray-300)'}` }}
            >
              <div style={{ padding: '14px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                      <StatusBadge status={ts.status} />
                      <span style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>{formatDate(ts.date)}</span>
                    </div>
                    <div style={{ fontWeight: 600, color: 'var(--gray-900)', marginBottom: 2 }}>
                      {ts.job_title || <span style={{ fontStyle: 'italic', color: 'var(--gray-500)', fontWeight: 400 }}>General / No specific job</span>}
                    </div>
                    <div style={{ display: 'flex', gap: 16, fontSize: '0.82rem', color: 'var(--gray-500)', flexWrap: 'wrap', marginBottom: ts.notes || ts.rejection_reason ? 8 : 0 }}>
                      <span>⏱ {ts.hours_worked}h worked</span>
                      {ts.break_minutes > 0 && <span>☕ {ts.break_minutes}min break</span>}
                      {ts.job_location && <span>📍 {ts.job_location}</span>}
                    </div>
                    {ts.notes && (
                      <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--gray-600)', fontStyle: 'italic' }}>
                        "{ts.notes}"
                      </p>
                    )}
                    {ts.rejection_reason && (
                      <div className="alert alert-error" style={{ marginTop: 8, padding: '8px 12px' }}>
                        <span>↩</span>
                        <span><strong>Rejected:</strong> {ts.rejection_reason} — Please edit and resubmit.</span>
                      </div>
                    )}
                    {ts.reviewed_by_name && ts.status === 'approved' && (
                      <p style={{ margin: '4px 0 0', fontSize: '0.75rem', color: 'var(--green-700)' }}>
                        ✓ Approved by {ts.reviewed_by_name}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexShrink: 0, alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--gray-900)' }}>{ts.hours_worked}h</span>
                    {(ts.status === 'draft' || ts.status === 'rejected') && (
                      <>
                        <button className="btn btn-outline btn-sm" onClick={() => setEditEntry(ts)}>Edit</button>
                        <button className="btn btn-primary btn-sm" onClick={() => setSubmitId(ts.id)}>Submit</button>
                      </>
                    )}
                    {ts.status === 'draft' && (
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red-500)' }} onClick={() => setDeleteId(ts.id)}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New entry modal */}
      <Modal open={showNew} onClose={() => setShowNew(false)} title="Log Work Hours">
        <TimesheetForm onSaved={handleSaved} onCancel={() => setShowNew(false)} />
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editEntry} onClose={() => setEditEntry(null)} title="Edit Timesheet Entry">
        {editEntry && (
          <TimesheetForm
            editData={editEntry}
            onSaved={handleSaved}
            onCancel={() => setEditEntry(null)}
          />
        )}
      </Modal>

      <ConfirmModal
        open={!!submitId}
        onClose={() => setSubmitId(null)}
        onConfirm={handleSubmit}
        title="Submit Timesheet"
        message="Submit this timesheet entry for admin approval? You won't be able to edit it until it's reviewed."
        confirmLabel="Submit"
        loading={submitting}
      />

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Entry"
        message="Permanently delete this timesheet entry?"
        confirmLabel="Delete"
        danger
        loading={deleting}
      />
    </div>
  );
}
