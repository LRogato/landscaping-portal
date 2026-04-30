import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { jobsApi } from '../../utils/api';
import { useToast } from '../common/Toast';
import { ConfirmModal } from '../common/Modal';
import LoadingSpinner from '../common/LoadingSpinner';

const STATUS_FILTERS = ['all', 'in_progress', 'open', 'completed'];

function formatDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function MyJobs() {
  const navigate = useNavigate();
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [unclaimId, setUnclaimId] = useState(null);
  const [unclaiming, setUnclaiming] = useState(false);
  const [markCompleteId, setMarkCompleteId] = useState(null);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    jobsApi.myJobs()
      .then(({ data }) => setJobs(data))
      .catch(() => toast.error('Failed to load jobs'))
      .finally(() => setLoading(false));
  }, []);

  async function handleUnclaim() {
    setUnclaiming(true);
    try {
      await jobsApi.unclaim(unclaimId);
      setJobs((prev) => prev.filter((j) => j.id !== unclaimId));
      setUnclaimId(null);
      toast.success('Job released back to the open pool');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to release job');
    } finally {
      setUnclaiming(false);
    }
  }

  async function handleMarkComplete() {
    setMarking(true);
    try {
      const { data } = await jobsApi.update(markCompleteId, { status: 'completed' });
      setJobs((prev) => prev.map((j) => j.id === markCompleteId ? data : j));
      setMarkCompleteId(null);
      toast.success('Job marked as completed!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update job');
    } finally {
      setMarking(false);
    }
  }

  const filtered = jobs.filter((j) => filter === 'all' || j.status === filter);

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">My Jobs</h1>
        <p className="page-subtitle">{jobs.length} job{jobs.length !== 1 ? 's' : ''} assigned to you</p>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="filters">
          {STATUS_FILTERS.map((s) => {
            const count = s === 'all' ? jobs.length : jobs.filter((j) => j.status === s).length;
            return (
              <button
                key={s}
                className={`filter-chip ${filter === s ? 'active' : ''}`}
                onClick={() => setFilter(s)}
              >
                {s.replace('_', ' ')} ({count})
              </button>
            );
          })}
        </div>
        <Link to="/jobs" className="btn btn-outline btn-sm">Browse Job Board</Link>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h3>{filter === 'all' ? 'No jobs assigned' : `No ${filter.replace('_', ' ')} jobs`}</h3>
            <p>{filter === 'all' ? 'Head to the job board to claim available work.' : 'Try a different filter.'}</p>
            {filter === 'all' && (
              <Link to="/jobs" className="btn btn-primary btn-sm" style={{ marginTop: 12, display: 'inline-flex' }}>
                Browse Job Board
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((job) => {
            const daysUntil = Math.ceil((new Date(job.date + 'T00:00:00') - new Date()) / 86400000);
            const isOverdue = daysUntil < 0 && job.status !== 'completed';

            return (
              <div
                key={job.id}
                className="card"
                style={{ borderLeft: `4px solid ${job.status === 'completed' ? 'var(--green-500)' : isOverdue ? 'var(--red-500)' : 'var(--orange-500)'}` }}
              >
                <div style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                        <span className={`badge badge-${job.status}`}>{job.status.replace('_', ' ')}</span>
                        {isOverdue && <span className="badge" style={{ background: 'var(--red-50)', color: 'var(--red-500)' }}>Overdue</span>}
                      </div>
                      <h3 style={{ margin: '0 0 6px', fontSize: '1rem' }}>{job.title}</h3>
                      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--gray-500)' }}>
                        <span>📍 {job.location}</span>
                        <span style={{ color: isOverdue ? 'var(--red-500)' : undefined, fontWeight: isOverdue ? 600 : undefined }}>
                          📅 {formatDate(job.date)}
                        </span>
                        <span>⏱ {job.estimated_hours}h est.</span>
                      </div>
                      {job.description && (
                        <p style={{
                          margin: '8px 0 0', fontSize: '0.82rem', color: 'var(--gray-500)',
                          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                        }}>
                          {job.description}
                        </p>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                      {job.status === 'in_progress' && (
                        <>
                          <button className="btn btn-primary btn-sm" onClick={() => setMarkCompleteId(job.id)}
                            style={{ background: 'var(--green-600)' }}>
                            ✅ Complete
                          </button>
                          <Link to="/timesheets/new" className="btn btn-outline btn-sm">⏱ Log Hours</Link>
                        </>
                      )}
                      <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/jobs/${job.id}`)}>
                        View
                      </button>
                      {job.status !== 'completed' && (
                        <button className="btn btn-ghost btn-sm" style={{ color: 'var(--gray-500)' }} onClick={() => setUnclaimId(job.id)}>
                          Release
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={!!unclaimId}
        onClose={() => setUnclaimId(null)}
        onConfirm={handleUnclaim}
        title="Release Job"
        message="Release this job back to the open pool? Other employees will be able to claim it."
        confirmLabel="Release Job"
        loading={unclaiming}
      />

      <ConfirmModal
        open={!!markCompleteId}
        onClose={() => setMarkCompleteId(null)}
        onConfirm={handleMarkComplete}
        title="Mark as Complete"
        message="Mark this job as completed? Make sure you've logged all your hours first."
        confirmLabel="Mark Complete"
        loading={marking}
      />
    </div>
  );
}
