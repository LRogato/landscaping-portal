import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { jobsApi, timesheetsApi, usersApi } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status.replace('_', ' ')}</span>;
}

function formatDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getInitials(name = '') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [pendingTs, setPendingTs] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      jobsApi.list(),
      timesheetsApi.list({ status: 'submitted' }),
      usersApi.list(),
      timesheetsApi.stats(),
    ]).then(([jobsRes, tsRes, usersRes, statsRes]) => {
      setJobs(jobsRes.data);
      setPendingTs(tsRes.data.slice(0, 6));
      setUsers(usersRes.data);
      setStats(statsRes.data);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullPage />;

  const openJobs = jobs.filter((j) => j.status === 'open').length;
  const inProgressJobs = jobs.filter((j) => j.status === 'in_progress').length;
  const completedJobs = jobs.filter((j) => j.status === 'completed').length;
  const activeEmployees = users.filter((u) => u.role === 'employee' && u.active).length;

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">Welcome back, {user?.name?.split(' ')[0]} · {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          </div>
          <Link to="/jobs/new" className="btn btn-primary">
            + Post New Job
          </Link>
        </div>
      </div>

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, marginBottom: 28 }}>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--blue-500)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div><div className="stat-value">{openJobs}</div><div className="stat-label">Open Jobs</div></div>
            <span className="stat-icon">📂</span>
          </div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--orange-500)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div><div className="stat-value">{inProgressJobs}</div><div className="stat-label">In Progress</div></div>
            <span className="stat-icon">🔧</span>
          </div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--green-500)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <div className="stat-value" style={{ color: stats?.pendingApproval > 0 ? 'var(--orange-500)' : undefined }}>
                {stats?.pendingApproval ?? 0}
              </div>
              <div className="stat-label">Timesheets Pending</div>
            </div>
            <span className="stat-icon">✅</span>
          </div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--teal-500)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div><div className="stat-value">{activeEmployees}</div><div className="stat-label">Active Employees</div></div>
            <span className="stat-icon">👥</span>
          </div>
        </div>
      </div>

      {/* Job status overview */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <h3 style={{ margin: 0 }}>Job Overview</h3>
            <Link to="/jobs" className="btn btn-ghost btn-sm">Manage →</Link>
          </div>
          <div className="card-body">
            {[
              { label: 'Open', count: openJobs, color: 'var(--blue-500)', status: 'open' },
              { label: 'In Progress', count: inProgressJobs, color: 'var(--orange-500)', status: 'in_progress' },
              { label: 'Completed', count: completedJobs, color: 'var(--green-600)', status: 'completed' },
            ].map((item) => (
              <div
                key={item.status}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, cursor: 'pointer' }}
                onClick={() => navigate(`/jobs?status=${item.status}`)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: item.color }} />
                  <span style={{ fontSize: '0.875rem', color: 'var(--gray-700)' }}>{item.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    height: 6, width: 100, background: 'var(--gray-200)', borderRadius: 3, overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%', width: `${jobs.length > 0 ? (item.count / jobs.length) * 100 : 0}%`,
                      background: item.color, borderRadius: 3, transition: 'width 0.4s ease',
                    }} />
                  </div>
                  <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'right', fontSize: '0.875rem' }}>{item.count}</span>
                </div>
              </div>
            ))}
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <Link to="/jobs/new" className="btn btn-primary btn-sm">+ New Job</Link>
              <Link to="/jobs" className="btn btn-secondary btn-sm">All Jobs</Link>
            </div>
          </div>
        </div>

        {/* Recent activity */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ margin: 0 }}>Team</h3>
            <Link to="/admin/users" className="btn btn-ghost btn-sm">Manage →</Link>
          </div>
          <div style={{ padding: '12px 0' }}>
            {users.filter((u) => u.active).slice(0, 6).map((u) => (
              <div key={u.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '8px 20px',
              }}>
                <div className="avatar avatar-sm" style={{ background: u.avatar_color || 'var(--green-700)' }}>
                  {getInitials(u.name)}
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {u.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{u.position}</div>
                </div>
                <span className={`badge badge-${u.role}`}>{u.role}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pending timesheets */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 style={{ margin: 0 }}>Timesheets Awaiting Approval</h3>
            {pendingTs.length > 0 && (
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--orange-500)' }}>
                {stats?.pendingApproval} timesheet{stats?.pendingApproval !== 1 ? 's' : ''} need your review
              </p>
            )}
          </div>
          <Link to="/admin/timesheets" className="btn btn-primary btn-sm">Review All →</Link>
        </div>
        {pendingTs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <h3>All caught up!</h3>
            <p>No timesheets awaiting approval.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Job</th>
                  <th>Hours</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingTs.map((ts) => (
                  <tr key={ts.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="avatar avatar-sm" style={{ background: ts.employee_color || 'var(--green-700)' }}>
                          {getInitials(ts.employee_name)}
                        </div>
                        <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{ts.employee_name}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{formatDate(ts.date)}</td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--gray-600)', maxWidth: 180 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ts.job_title || <span style={{ fontStyle: 'italic', color: 'var(--gray-400)' }}>General</span>}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{ts.hours_worked}h</td>
                    <td>
                      <Link to="/admin/timesheets" className="btn btn-outline btn-sm">Review</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
