const express = require('express');
const { getJobs, getJob, createJob, updateJob, deleteJob } = require('../store');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// All jobs (filtered)
router.get('/', (req, res) => {
  const { status, mine } = req.query;
  const filter = {};
  if (status)                                    filter.status = status;
  if (mine === 'true')                           filter.assigned_to = req.user.id;
  res.json(getJobs(filter));
});

// Open, unassigned jobs
router.get('/available', (_req, res) => {
  const jobs = getJobs({ status: 'open' }).filter(j => !j.assigned_to);
  res.json(jobs);
});

// Jobs assigned to current user
router.get('/my', (req, res) => {
  res.json(getJobs({ assigned_to: req.user.id }));
});

router.get('/:id', (req, res) => {
  const job = getJob(parseInt(req.params.id));
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

router.post('/', requireAdmin, (req, res) => {
  const { title, location, date, estimated_hours, description, status, priority, assigned_to } = req.body;
  if (!title || !location || !date || !estimated_hours) {
    return res.status(400).json({ error: 'Title, location, date and estimated hours are required' });
  }
  const job = createJob({
    title, location, date, estimated_hours, description,
    status: status || 'open',
    priority: priority || 'medium',
    created_by: req.user.id,
    assigned_to: assigned_to || null,
  });
  res.status(201).json(job);
});

router.put('/:id', (req, res) => {
  const id  = parseInt(req.params.id);
  const job = getJob(id);
  if (!job) return res.status(404).json({ error: 'Job not found' });

  const isAdmin    = req.user.role === 'admin';
  const isAssigned = job.assigned_to === req.user.id;
  if (!isAdmin && !isAssigned) return res.status(403).json({ error: 'Access denied' });

  // Employees may only update status
  const { title, location, date, estimated_hours, description, status, priority, assigned_to } = req.body;
  if (!isAdmin && (title || location || date || estimated_hours || description || priority || assigned_to !== undefined)) {
    return res.status(403).json({ error: 'Employees can only update job status' });
  }

  const updated = updateJob(id, { title, location, date, estimated_hours, description, status, priority, assigned_to });
  res.json(updated);
});

router.delete('/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id);
  if (!getJob(id)) return res.status(404).json({ error: 'Job not found' });
  deleteJob(id);
  res.json({ message: 'Job deleted successfully' });
});

router.post('/:id/claim', (req, res) => {
  const id  = parseInt(req.params.id);
  const job = getJob(id);
  if (!job)                   return res.status(404).json({ error: 'Job not found' });
  if (job.status !== 'open')  return res.status(400).json({ error: 'Job is not open' });
  if (job.assigned_to)        return res.status(400).json({ error: 'Job is already claimed' });

  const updated = updateJob(id, { assigned_to: req.user.id, status: 'in_progress' });
  res.json(updated);
});

router.post('/:id/unclaim', (req, res) => {
  const id  = parseInt(req.params.id);
  const job = getJob(id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  if (job.assigned_to !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only release jobs assigned to you' });
  }
  const updated = updateJob(id, { assigned_to: null, status: 'open' });
  res.json(updated);
});

module.exports = router;
