import React, { useEffect, useState, useCallback } from 'react';
import { timesheetsApi, usersApi } from '../../utils/api';
import { useToast } from '../common/Toast';
import Modal from '../common/Modal';
import LoadingSpinner from '../common/LoadingSpinner';

const STATUS_FILTERS = ['all', 'submitted', 'approved', 'rejected', 'draft'];

function formatDate(str) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(str) {
  if (!str) return '—';
  return new Date(str).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function getInitials(name = '') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status}</span>;
}

function RejectModal({ open, onClose, onConfirm, loading }) {
  const [reason, setReason] = useState('');
  function handleConfirm() { onConfirm(reason); }
  function handleClose() { setReason(''); onClose(); }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Reject Timesheet"
      footer={
        <>
          <button className="btn btn-secondary" onClick={handleClose} disabled={loading}>Cancel</button>
          <button className="btn btn-danger" onClick={handleConfirm} disabled={loading || !reason.trim()}>
            {loading ? <span className="spinner spinner-sm" /> : 'Reject'}
          </button>
        </>
      }
    >
      <p style={{ color: 'var(--gray-600)', marginBottom: 16 }}>
        Provide a reason so the employee knows what to fix before resubmitting.
      </p>
      <div className="form-group">
        <label className="form-label required">Rejection Reason</label>
        <textarea
          className="form-textarea"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Please link this entry to a specific job, or clarify the hours logged."
          rows={3}
        />
      </div>
    </Modal>
  );
}

export default function AdminTimesheets() {
  const toast = useToast();
  const [timesheets, setTimesheets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('submitted');
  const [empFilter, setEmpFilter] = useState('all');
  const [actionId, setActionId] = useState(null);
  const [approving, setApproving] = useState(null);
  const [rejectId, setRejectId] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [detail, setDetail] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const [tsRes, usersRes] = await Promise.all([
        timesheetsApi.list(),
        usersApi.list(),
      ]);
      setTimesheets(tsRes.data);
      setEmployees(usersRes.data.filter((u) => u.role === 'employee' && u.active));
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function handleApprove(id) {
    setApproving(id);
    try {
      await timesheetsApi.approve(id);
      toast.success('Timesheet approved!');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to approve');
    } finally {
      setApproving(null);
    }
  }

  async function handleReject(reason) {
    setRejecting(true);
    try {
      await timesheetsApi.reject(rejectId, reason);
      toast.success('Timesheet rejected with feedback');
      setRejectId(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reject');
    } finally {
      setRejecting(false);
    }
  }

  const filtered = timesheets
    .filter((t) => filter === 'all' || t.status === filter)
    .filter((t) => empFilter === 'all' || t.employee_id === parseInt(empFilter));

  const pendingCount = timesheets.filter((t) => t.status === 'submitted').length;
  const totalApproved = timesheets.filter((t) => t.status === 'approved').reduce((s, t) => s + t.hours_worked, 0);

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Timesheet Approvals</h1>
        <p className="page-subtitle">
          {pendingCount > 0
            ? <span style={{ color: 'var(--orange-500)', fontWeight: 600 }}>{pendingCount} timesheet{pendingCount !== 1 ? 's' : ''} awaiting review</span>
            : 'All timesheets reviewed — great job!'}
        </p>
      </div>

      {/* Summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24 }}>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--orange-500)' }}>
          <div className="stat-value" style={{ color: pendingCount > 0 ? 'var(--orange-500)' : undefined }}>{pendingCount}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--green-500)' }}>
          <div className="stat-value">{timesheets.filter((t) => t.status === 'approved').length}</div>
          <div className="stat-label">Approved</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--blue-500)' }}>
          <div className="stat-value">{totalApproved.toFixed(1)}</div>
          <div className="stat-label">Total Approved Hours</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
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

        <select
          className="form-select"
          style={{ maxWidth: 220 }}
          value={empFilter}
          onChange={(e) => setEmpFilter(e.target.value)}
        >
          <option value="all">All Employees</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>
      </div>

      {/* Timesheet table */}
      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <h3>{filter === 'submitted' ? 'No pending timesheets' : 'No timesheets found'}</h3>
            <p>{filter === 'submitted' ? 'All submitted timesheets have been reviewed.' : 'Try adjusting your filters.'}</p>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Job</th>
                  <th>Hours</th>
                  <th>Break</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((ts) => (
                  <React.Fragment key={ts.id}>
                    <tr
                      style={{
                        background: ts.status === 'submitted' ? 'rgba(255,152,0,0.04)' : undefined,
                        cursor: 'pointer',
                      }}
                      onClick={() => setDetail(detail?.id === ts.id ? null : ts)}
                    >
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="avatar avatar-sm" style={{ background: ts.employee_color || 'var(--green-700)' }}>
                            {getInitials(ts.employee_name)}
                          </div>
                          <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{ts.employee_name}</span>
                        </div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>{formatDate(ts.date)}</td>
                      <td style={{ maxWidth: 180 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.85rem', color: 'var(--gray-600)' }}>
                          {ts.job_title || <em style={{ color: 'var(--gray-400)' }}>General</em>}
                        </div>
                      </td>
                      <td style={{ fontWeight: 700 }}>{ts.hours_worked}h</td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>
                        {ts.break_minutes > 0 ? `${ts.break_minutes}m` : '—'}
                      </td>
                      <td><StatusBadge status={ts.status} /></td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>
                        {ts.submitted_at ? formatDateTime(ts.submitted_at) : '—'}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        {ts.status === 'submitted' && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => handleApprove(ts.id)}
                              disabled={approving === ts.id}
                              style={{ background: 'var(--green-600)', minWidth: 70 }}
                            >
                              {approving === ts.id ? <span className="spinner spinner-sm" /> : '✓ Approve'}
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => setRejectId(ts.id)}
                            >
                              ✕ Reject
                            </button>
                          </div>
                        )}
                        {ts.status === 'approved' && (
                          <span style={{ fontSize: '0.8rem', color: 'var(--green-700)', fontWeight: 500 }}>
                            ✓ By {ts.reviewed_by_name}
                          </span>
                        )}
                        {ts.status === 'rejected' && (
                          <span style={{ fontSize: '0.8rem', color: 'var(--red-500)' }}>✕ Rejected</span>
                        )}
                      </td>
                    </tr>

                    {/* Expanded detail row */}
                    {detail?.id === ts.id && (
                      <tr style={{ background: 'var(--gray-50)' }}>
                        <td colSpan={8} style={{ padding: '12px 20px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: '0.875rem' }}>
                            <div>
                              <strong>Notes from employee:</strong>
                              <p style={{ margin: '4px 0 0', color: 'var(--gray-600)', fontStyle: ts.notes ? 'normal' : 'italic' }}>
                                {ts.notes || 'No notes provided'}
                              </p>
                            </div>
                            {ts.rejection_reason && (
                              <div>
                                <strong style={{ color: 'var(--red-500)' }}>Rejection reason:</strong>
                                <p style={{ margin: '4px 0 0', color: 'var(--red-500)' }}>{ts.rejection_reason}</p>
                              </div>
                            )}
                            {ts.reviewed_at && (
                              <div>
                                <strong>Reviewed:</strong>
                                <p style={{ margin: '4px 0 0', color: 'var(--gray-600)' }}>
                                  {formatDateTime(ts.reviewed_at)} by {ts.reviewed_by_name}
                                </p>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <RejectModal
        open={!!rejectId}
        onClose={() => setRejectId(null)}
        onConfirm={handleReject}
        loading={rejecting}
      />
    </div>
  );
}
