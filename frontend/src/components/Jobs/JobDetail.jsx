import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { jobsApi } from '../../utils/api';
import { useToast } from '../common/Toast';
import { ConfirmModal } from '../common/Modal';
import LoadingSpinner from '../common/LoadingSpinner';

function formatDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function formatDateTime(str) {
  if (!str) return '—';
  return new Date(str).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const PRIORITY_STYLES = {
  high:   { bg: 'var(--red-50)',    color: 'var(--red-500)',    label: '🔴 High' },
  medium: { bg: 'var(--orange-50)', color: 'var(--orange-500)', label: '🟡 Medium' },
  low:    { bg: 'var(--green-50)',  color: 'var(--green-700)',  label: '🟢 Low' },
};

export default function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showUnclaim, setShowUnclaim] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    jobsApi.get(id)
      .then(({ data }) => setJob(data))
      .catch(() => toast.error('Job not found'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleClaim() {
    setActionLoading(true);
    try {
      const { data } = await jobsApi.claim(id);
      setJob(data);
      toast.success('Job claimed! It\'s now assigned to you.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to claim job');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUnclaim() {
    setActionLoading(true);
    try {
      const { data } = await jobsApi.unclaim(id);
      setJob(data);
      setShowUnclaim(false);
      toast.success('Job released back to the pool.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to release job');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleMarkComplete() {
    setActionLoading(true);
    try {
      const { data } = await jobsApi.update(id, { status: 'completed' });
      setJob(data);
      toast.success('Job marked as completed!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await jobsApi.delete(id);
      toast.success('Job deleted');
      navigate('/jobs');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete job');
      setDeleting(false);
    }
  }

  if (loading) return <LoadingSpinner fullPage />;
  if (!job) return <div className="page"><div className="alert alert-error">Job not found.</div></div>;

  const isAssigned = job.assigned_to === user?.id;
  const canClaim = !isAdmin && job.status === 'open' && !job.assigned_to;
  const canUnclaim = (isAssigned || isAdmin) && job.status !== 'completed';
  const canMarkComplete = (isAssigned || isAdmin) && job.status === 'in_progress';
  const priority = PRIORITY_STYLES[job.priority] || PRIORITY_STYLES.medium;

  const daysUntil = Math.ceil((new Date(job.date + 'T00:00:00') - new Date()) / 86400000);

  return (
    <div className="page">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="btn btn-ghost btn-sm"
        style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}
      >
        ← Back
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 24, alignItems: 'start' }}>
        <div>
          {/* Header */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
              <span className={`badge badge-${job.status}`} style={{ fontSize: '0.85rem', padding: '4px 12px' }}>
                {job.status.replace('_', ' ')}
              </span>
              <span style={{
                padding: '3px 10px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 600,
                background: priority.bg, color: priority.color,
              }}>
                {priority.label} Priority
              </span>
              {daysUntil === 0 && <span className="badge" style={{ background: 'var(--orange-50)', color: 'var(--orange-500)' }}>Today</span>}
              {daysUntil < 0 && job.status !== 'completed' && <span className="badge" style={{ background: 'var(--red-50)', color: 'var(--red-500)' }}>Overdue</span>}
            </div>
            <h1 style={{ fontSize: '1.5rem', marginBottom: 4 }}>{job.title}</h1>
            <p style={{ color: 'var(--gray-500)', margin: 0 }}>Posted by {job.created_by_name} · {formatDateTime(job.created_at)}</p>
          </div>

          {/* Details */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><h3 style={{ margin: 0 }}>Job Details</h3></div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                {[
                  { icon: '📍', label: 'Location', value: job.location },
                  { icon: '📅', label: 'Scheduled Date', value: formatDate(job.date) },
                  { icon: '⏱', label: 'Estimated Hours', value: `${job.estimated_hours} hours` },
                  { icon: '👤', label: 'Assigned To', value: job.assigned_to_name || <em style={{ color: 'var(--gray-400)' }}>Unassigned</em> },
                ].map((item) => (
                  <div key={item.label}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>
                      {item.icon} {item.label}
                    </div>
                    <div style={{ fontWeight: 500, color: 'var(--gray-900)' }}>{item.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {job.description && (
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="card-header"><h3 style={{ margin: 0 }}>Description & Instructions</h3></div>
              <div className="card-body">
                <p style={{ margin: 0, lineHeight: 1.7, color: 'var(--gray-700)', whiteSpace: 'pre-line' }}>{job.description}</p>
              </div>
            </div>
          )}

          {/* Assignment status */}
          {isAssigned && (
            <div className="alert alert-success" style={{ marginBottom: 16 }}>
              <span>✓</span>
              <span>This job is assigned to you. Mark it complete when finished, or log your hours in Timesheets.</span>
            </div>
          )}
        </div>

        {/* Action panel */}
        <div style={{ minWidth: 200, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {canClaim && (
            <button className="btn btn-primary" onClick={handleClaim} disabled={actionLoading}>
              {actionLoading ? <span className="spinner spinner-sm" /> : '✋ Claim This Job'}
            </button>
          )}
          {canMarkComplete && (
            <button className="btn btn-primary" onClick={handleMarkComplete} disabled={actionLoading}
              style={{ background: 'var(--green-600)' }}>
              {actionLoading ? <span className="spinner spinner-sm" /> : '✅ Mark Complete'}
            </button>
          )}
          {canUnclaim && (
            <button className="btn btn-outline" onClick={() => setShowUnclaim(true)} disabled={actionLoading}>
              Release Job
            </button>
          )}
          {isAdmin && (
            <>
              <Link to={`/jobs/${id}/edit`} className="btn btn-secondary">✏️ Edit Job</Link>
              <button className="btn btn-danger" onClick={() => setShowDelete(true)}>🗑 Delete Job</button>
            </>
          )}
          {isAssigned && (
            <Link to="/timesheets/new" className="btn btn-outline" style={{ textAlign: 'center' }}>
              ⏱ Log Hours
            </Link>
          )}
        </div>
      </div>

      <ConfirmModal
        open={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Delete Job"
        message={`Are you sure you want to delete "${job.title}"? This cannot be undone.`}
        confirmLabel="Delete Job"
        danger
        loading={deleting}
      />

      <ConfirmModal
        open={showUnclaim}
        onClose={() => setShowUnclaim(false)}
        onConfirm={handleUnclaim}
        title="Release Job"
        message="Release this job back to the open pool? It will become available for other employees."
        confirmLabel="Release Job"
        loading={actionLoading}
      />
    </div>
  );
}
