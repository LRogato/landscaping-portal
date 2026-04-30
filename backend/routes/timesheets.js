const express = require('express');
const {
  getTimesheets, getTimesheet,
  createTimesheet, updateTimesheet, deleteTimesheet,
  getTimesheetStats,
} = require('../store');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

const now = () => new Date().toISOString().replace('T', ' ').substring(0, 19);

router.get('/', (req, res) => {
  const { status, employee_id } = req.query;
  const filter = {};
  if (req.user.role === 'employee') filter.employee_id = req.user.id;
  else if (employee_id)             filter.employee_id = parseInt(employee_id);
  if (status) filter.status = status;
  res.json(getTimesheets(filter));
});

router.get('/stats', (req, res) => {
  const empId   = req.user.role === 'employee' ? req.user.id : parseInt(req.query.employee_id || req.user.id);
  const isAdmin = req.user.role === 'admin';
  res.json(getTimesheetStats(empId, isAdmin));
});

router.get('/:id', (req, res) => {
  const ts = getTimesheet(parseInt(req.params.id));
  if (!ts) return res.status(404).json({ error: 'Timesheet not found' });
  if (req.user.role === 'employee' && ts.employee_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  res.json(ts);
});

router.post('/', (req, res) => {
  const { job_id, date, hours_worked, break_minutes = 0, notes } = req.body;
  if (!date || !hours_worked) {
    return res.status(400).json({ error: 'Date and hours worked are required' });
  }
  const h = parseFloat(hours_worked);
  if (h <= 0 || h > 24) return res.status(400).json({ error: 'Hours must be between 0 and 24' });

  const ts = createTimesheet({
    employee_id: req.user.id,
    job_id: job_id || null,
    date, hours_worked: h,
    break_minutes: parseInt(break_minutes) || 0,
    notes: notes || null,
  });
  res.status(201).json(ts);
});

router.put('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const ts = getTimesheet(id);
  if (!ts) return res.status(404).json({ error: 'Timesheet not found' });
  if (req.user.role === 'employee' && ts.employee_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  if (ts.status !== 'draft' && ts.status !== 'rejected') {
    return res.status(400).json({ error: 'Only draft or rejected timesheets can be edited' });
  }
  const { job_id, date, hours_worked, break_minutes, notes } = req.body;
  if (hours_worked) {
    const h = parseFloat(hours_worked);
    if (h <= 0 || h > 24) return res.status(400).json({ error: 'Hours must be between 0 and 24' });
  }
  const updated = updateTimesheet(id, {
    job_id, date, hours_worked, break_minutes, notes,
    status: 'draft', rejection_reason: null,
  });
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const ts = getTimesheet(id);
  if (!ts) return res.status(404).json({ error: 'Timesheet not found' });
  if (req.user.role === 'employee' && ts.employee_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  if (ts.status === 'approved') {
    return res.status(400).json({ error: 'Approved timesheets cannot be deleted' });
  }
  deleteTimesheet(id);
  res.json({ message: 'Timesheet deleted' });
});

router.post('/:id/submit', (req, res) => {
  const id = parseInt(req.params.id);
  const ts = getTimesheet(id);
  if (!ts) return res.status(404).json({ error: 'Timesheet not found' });
  if (ts.employee_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });
  if (ts.status !== 'draft' && ts.status !== 'rejected') {
    return res.status(400).json({ error: 'Only draft or rejected timesheets can be submitted' });
  }
  const updated = updateTimesheet(id, {
    status: 'submitted', submitted_at: now(), rejection_reason: null,
  });
  res.json(updated);
});

router.post('/:id/approve', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id);
  const ts = getTimesheet(id);
  if (!ts) return res.status(404).json({ error: 'Timesheet not found' });
  if (ts.status !== 'submitted') return res.status(400).json({ error: 'Only submitted timesheets can be approved' });
  const updated = updateTimesheet(id, {
    status: 'approved', reviewed_at: now(), reviewed_by: req.user.id, rejection_reason: null,
  });
  res.json(updated);
});

router.post('/:id/reject', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id);
  const ts = getTimesheet(id);
  if (!ts) return res.status(404).json({ error: 'Timesheet not found' });
  if (ts.status !== 'submitted') return res.status(400).json({ error: 'Only submitted timesheets can be rejected' });
  const { reason } = req.body;
  const updated = updateTimesheet(id, {
    status: 'rejected', reviewed_at: now(), reviewed_by: req.user.id,
    rejection_reason: reason || 'No reason provided',
  });
  res.json(updated);
});

module.exports = router;
