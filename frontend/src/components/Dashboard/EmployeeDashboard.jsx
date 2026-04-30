import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { jobsApi, timesheetsApi } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';

function getInitials(name = '') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status.replace('_', ' ')}</span>;
}

function formatDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [myJobs, setMyJobs] = useState([]);
  const [recentTs, setRecentTs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      jobsApi.myJobs(),
      timesheetsApi.list({ status: undefined }),
      timesheetsApi.stats(),
    ]).then(([jobsRes, tsRes, statsRes]) => {
      setMyJobs(jobsRes.data.slice(0, 5));
      setRecentTs(tsRes.data.slice(0, 5));
      setStats(statsRes.data);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullPage />;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="page">
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 4 }}>
          <div className="avatar avatar-lg" style={{ background: user?.avatar_color || 'var(--green-700)' }}>
            {getInitials(user?.name)}
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', marginBottom: 2 }}>{greeting()}, {user?.name?.split(' ')[0]}! 👋</h1>
            <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', margin: 0 }}>
              {user?.position} · Here's what's on your plate today
            </p>
          </div>
        </div>
      </div>

      {/* Stats row */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 28 }}>
          <div className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="stat-value">{Number(stats.hoursThisWeek).toFixed(1)}</div>
                <div className="stat-label">Hours This Week</div>
              </div>
              <span className="stat-icon">⏱</span>
            </div>
          </div>
          <div className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="stat-value">{myJobs.length}</div>
                <div className="stat-label">Active Jobs</div>
              </div>
              <span className="stat-icon">🌿</span>
            </div>
          </div>
          <div className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="stat-value" style={{ color: stats.pendingCount > 0 ? 'var(--orange-500)' : undefined }}>
                  {stats.pendingCount}
                </div>
                <div className="stat-label">Pending Approval</div>
              </div>
              <span className="stat-icon">📋</span>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* My Jobs */}
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-header">
            <h3 style={{ margin: 0 }}>My Assigned Jobs</h3>
            <Link to="/my-jobs" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {myJobs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🌿</div>
              <h3>No jobs assigned yet</h3>
              <p>Check the job board to pick up available work.</p>
              <Link to="/jobs" className="btn btn-primary btn-sm" style={{ marginTop: 12, display: 'inline-flex' }}>
                Browse Job Board
              </Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Job</th>
                    <th>Location</th>
                    <th>Date</th>
                    <th>Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myJobs.map((job) => (
                    <tr key={job.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/jobs/${job.id}`)}>
                      <td style={{ fontWeight: 500, maxWidth: 200 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{job.title}</div>
                      </td>
                      <td style={{ color: 'var(--gray-500)', fontSize: '0.85rem' }}>
                        <div style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{job.location}</div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>{formatDate(job.date)}</td>
                      <td>{job.estimated_hours}h</td>
                      <td><StatusBadge status={job.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Timesheets */}
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-header">
            <h3 style={{ margin: 0 }}>Recent Timesheets</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <Link to="/timesheets/new" className="btn btn-primary btn-sm">+ Log Time</Link>
              <Link to="/timesheets" className="btn btn-ghost btn-sm">View all →</Link>
            </div>
          </div>
          {recentTs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">⏱</div>
              <h3>No timesheets yet</h3>
              <p>Log your hours to track your work.</p>
              <Link to="/timesheets/new" className="btn btn-primary btn-sm" style={{ marginTop: 12, display: 'inline-flex' }}>
                Log Time
              </Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Job</th>
                    <th>Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTs.map((ts) => (
                    <tr key={ts.id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>{formatDate(ts.date)}</td>
                      <td style={{ color: 'var(--gray-600)', fontSize: '0.85rem', maxWidth: 200 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ts.job_title || <span style={{ color: 'var(--gray-400)', fontStyle: 'italic' }}>General / No job</span>}
                        </div>
                      </td>
                      <td>{ts.hours_worked}h</td>
                      <td><StatusBadge status={ts.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
