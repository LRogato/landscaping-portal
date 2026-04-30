import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { jobsApi } from '../../utils/api';
import { useToast } from '../common/Toast';
import { ConfirmModal } from '../common/Modal';
import LoadingSpinner from '../common/LoadingSpinner';

const STATUS_FILTERS = ['all', 'open', 'in_progress', 'completed'];
const PRIORITY_COLORS = { high: 'var(--red-500)', medium: 'var(--orange-500)', low: 'var(--green-600)' };

function formatDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function JobCard({ job, onClaim, onView, isAdmin, claiming }) {
  const daysUntil = Math.ceil((new Date(job.date + 'T00:00:00') - new Date()) / 86400000);
  const isOverdue = daysUntil < 0 && job.status !== 'completed';
  const isToday = daysUntil === 0;

  return (
    <div className="job-card" onClick={() => onView(job.id)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <div
              style={{
                width: 8, height: 8, borderRadius: '50%',
                background: PRIORITY_COLORS[job.priority] || 'var(--gray-400)',
                flexShrink: 0,
              }}
              title={`${job.priority} priority`}
            />
            <span className="job-card-title">{job.title}</span>
          </div>
          <div className="job-card-meta">
            <span>📍 {job.location}</span>
            <span style={{ color: isOverdue ? 'var(--red-500)' : isToday ? 'var(--orange-500)' : undefined, fontWeight: (isOverdue || isToday) ? 600 : undefined }}>
              📅 {formatDate(job.date)}{isToday ? ' (Today)' : isOverdue ? ' (Overdue)' : ''}
            </span>
            <span>⏱ {job.estimated_hours}h est.</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
          <span className={`badge badge-${job.status}`}>{job.status.replace('_', ' ')}</span>
          <span className={`badge badge-${job.priority}`} style={{ fontSize: '0.7rem' }}>{job.priority}</span>
        </div>
      </div>

      {job.description && (
        <p style={{
          fontSize: '0.82rem', color: 'var(--gray-500)', margin: '8px 0',
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {job.description}
        </p>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
        {job.assigned_to_name ? (
          <span style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>
            👤 {job.assigned_to_name}
          </span>
        ) : (
          <span style={{ fontSize: '0.8rem', color: 'var(--green-700)', fontWeight: 500 }}>
            ✓ Available
          </span>
        )}

        <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          {isAdmin && (
            <Link to={`/jobs/${job.id}/edit`} className="btn btn-ghost btn-sm">Edit</Link>
          )}
          {!isAdmin && job.status === 'open' && !job.assigned_to && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => onClaim(job.id)}
              disabled={claiming === job.id}
            >
              {claiming === job.id ? <span className="spinner spinner-sm" /> : 'Claim Job'}
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={() => onView(job.id)}>
            Details
          </button>
        </div>
      </div>
    </div>
  );
}

export default function JobBoard() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [claiming, setClaiming] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchJobs = useCallback(async () => {
    try {
      const params = statusFilter !== 'all' ? { status: statusFilter } : {};
      const { data } = await jobsApi.list(params);
      setJobs(data);
    } catch {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  async function handleClaim(id) {
    setClaiming(id);
    try {
      await jobsApi.claim(id);
      toast.success('Job claimed! It\'s now in your assigned jobs.');
      fetchJobs();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to claim job');
    } finally {
      setClaiming(null);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await jobsApi.delete(deleteId);
      toast.success('Job deleted');
      setDeleteId(null);
      fetchJobs();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete job');
    } finally {
      setDeleting(false);
    }
  }

  const filtered = jobs.filter((j) =>
    search === '' ||
    j.title.toLowerCase().includes(search.toLowerCase()) ||
    j.location.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="page-title">{isAdmin ? 'All Jobs' : 'Job Board'}</h1>
            <p className="page-subtitle">
              {isAdmin ? `${jobs.length} total jobs` : 'Browse and claim available jobs'}
            </p>
          </div>
          {isAdmin && (
            <Link to="/jobs/new" className="btn btn-primary">+ Post Job</Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="text"
          className="form-input"
          placeholder="Search by title or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 280, flex: 1 }}
        />
        <div className="filters">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              className={`filter-chip ${statusFilter === s ? 'active' : ''}`}
              onClick={() => setStatusFilter(s)}
            >
              {s === 'all' ? `All (${jobs.length})` : s.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3>No jobs found</h3>
            <p>{search ? 'Try a different search term or clear the filter.' : 'No jobs match the selected filter.'}</p>
            {isAdmin && (
              <Link to="/jobs/new" className="btn btn-primary btn-sm" style={{ marginTop: 12, display: 'inline-flex' }}>
                Post First Job
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {filtered.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              isAdmin={isAdmin}
              claiming={claiming}
              onClaim={handleClaim}
              onView={(id) => navigate(`/jobs/${id}`)}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Job"
        message="Are you sure you want to permanently delete this job? This cannot be undone."
        confirmLabel="Delete Job"
        danger
        loading={deleting}
      />
    </div>
  );
}
