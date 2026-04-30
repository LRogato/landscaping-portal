/**
 * store.js — Pure JSON file-based data store.
 * Reads and writes backend/db.json; no native dependencies required.
 */
const fs   = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'db.json');

const EMPTY_DB = {
  sequences:  { users: 0, jobs: 0, timesheets: 0 },
  users:      [],
  jobs:       [],
  timesheets: [],
};

// ── Low-level I/O ─────────────────────────────────────────────────────────────

function readDb() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return JSON.parse(JSON.stringify(EMPTY_DB));
  }
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function nextId(db, table) {
  db.sequences[table] = (db.sequences[table] || 0) + 1;
  return db.sequences[table];
}

const now = () => new Date().toISOString().replace('T', ' ').substring(0, 19);

// ── Users ─────────────────────────────────────────────────────────────────────

function sanitizeUser(u) {
  if (!u) return null;
  const { password_hash, ...safe } = u;
  return safe;
}

function getUsers(filter = {}) {
  const db = readDb();
  let list = db.users;
  if (filter.role)              list = list.filter(u => u.role === filter.role);
  if (filter.active !== undefined) list = list.filter(u => u.active === (filter.active ? 1 : 0));
  return list
    .sort((a, b) => (b.role === 'admin' ? 1 : 0) - (a.role === 'admin' ? 1 : 0) || a.name.localeCompare(b.name))
    .map(sanitizeUser);
}

function getUser(id) {
  const db = readDb();
  return sanitizeUser(db.users.find(u => u.id === parseInt(id)) || null);
}

function getUserRaw(id) {
  const db = readDb();
  return db.users.find(u => u.id === parseInt(id)) || null;
}

function getUserByEmail(email) {
  const db = readDb();
  return db.users.find(u => u.email === email.toLowerCase().trim()) || null;
}

function createUser(data) {
  const db = readDb();
  const id = nextId(db, 'users');
  const user = {
    id,
    name:         data.name,
    email:        data.email.toLowerCase().trim(),
    password_hash: data.password_hash,
    role:         data.role || 'employee',
    phone:        data.phone || null,
    position:     data.position || null,
    hire_date:    data.hire_date || null,
    avatar_color: data.avatar_color || '#2E7D32',
    active:       1,
    created_at:   now(),
    updated_at:   now(),
  };
  db.users.push(user);
  writeDb(db);
  return sanitizeUser(user);
}

function updateUser(id, data) {
  const db = readDb();
  const u = db.users.find(u => u.id === parseInt(id));
  if (!u) return null;
  if (data.name !== undefined)         u.name         = data.name;
  if (data.email !== undefined)        u.email        = data.email.toLowerCase().trim();
  if (data.role !== undefined)         u.role         = data.role;
  if (data.phone !== undefined)        u.phone        = data.phone;
  if (data.position !== undefined)     u.position     = data.position;
  if (data.hire_date !== undefined)    u.hire_date    = data.hire_date;
  if (data.avatar_color !== undefined) u.avatar_color = data.avatar_color;
  if (data.active !== undefined)       u.active       = data.active ? 1 : 0;
  if (data.password_hash)              u.password_hash = data.password_hash;
  u.updated_at = now();
  writeDb(db);
  return sanitizeUser(u);
}

// ── Jobs ──────────────────────────────────────────────────────────────────────

function enrichJob(job, db) {
  if (!job) return null;
  const creator  = db.users.find(u => u.id === job.created_by);
  const assignee = db.users.find(u => u.id === job.assigned_to);
  return {
    ...job,
    created_by_name:    creator?.name       || null,
    assigned_to_name:   assignee?.name      || null,
    assigned_to_color:  assignee?.avatar_color || null,
  };
}

function getJobs(filter = {}) {
  const db = readDb();
  let list = db.jobs;
  if (filter.status)       list = list.filter(j => j.status === filter.status);
  if (filter.assigned_to !== undefined) {
    const aid = filter.assigned_to;
    list = aid === null
      ? list.filter(j => !j.assigned_to)
      : list.filter(j => j.assigned_to === parseInt(aid));
  }
  return list
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
    .map(j => enrichJob(j, db));
}

function getJob(id) {
  const db  = readDb();
  const job = db.jobs.find(j => j.id === parseInt(id));
  return enrichJob(job || null, db);
}

function createJob(data) {
  const db = readDb();
  const id = nextId(db, 'jobs');
  const job = {
    id,
    title:           data.title,
    location:        data.location,
    date:            data.date,
    estimated_hours: parseFloat(data.estimated_hours),
    description:     data.description || null,
    status:          data.status   || 'open',
    priority:        data.priority || 'medium',
    created_by:      data.created_by  || null,
    assigned_to:     data.assigned_to || null,
    created_at:      now(),
    updated_at:      now(),
  };
  db.jobs.push(job);
  writeDb(db);
  return enrichJob(job, db);
}

function updateJob(id, data) {
  const db  = readDb();
  const job = db.jobs.find(j => j.id === parseInt(id));
  if (!job) return null;
  if (data.title !== undefined)           job.title           = data.title;
  if (data.location !== undefined)        job.location        = data.location;
  if (data.date !== undefined)            job.date            = data.date;
  if (data.estimated_hours !== undefined) job.estimated_hours = parseFloat(data.estimated_hours);
  if (data.description !== undefined)     job.description     = data.description;
  if (data.status !== undefined)          job.status          = data.status;
  if (data.priority !== undefined)        job.priority        = data.priority;
  if (data.assigned_to !== undefined)     job.assigned_to     = data.assigned_to || null;
  job.updated_at = now();
  writeDb(db);
  return enrichJob(job, db);
}

function deleteJob(id) {
  const db  = readDb();
  const idx = db.jobs.findIndex(j => j.id === parseInt(id));
  if (idx === -1) return false;
  db.jobs.splice(idx, 1);
  writeDb(db);
  return true;
}

// ── Timesheets ────────────────────────────────────────────────────────────────

function enrichTs(ts, db) {
  if (!ts) return null;
  const emp      = db.users.find(u => u.id === ts.employee_id);
  const reviewer = ts.reviewed_by ? db.users.find(u => u.id === ts.reviewed_by) : null;
  const job      = ts.job_id ? db.jobs.find(j => j.id === ts.job_id) : null;
  return {
    ...ts,
    employee_name:    emp?.name            || null,
    employee_color:   emp?.avatar_color    || null,
    reviewed_by_name: reviewer?.name       || null,
    job_title:        job?.title           || null,
    job_location:     job?.location        || null,
  };
}

function getTimesheets(filter = {}) {
  const db = readDb();
  let list = db.timesheets;
  if (filter.employee_id) list = list.filter(t => t.employee_id === parseInt(filter.employee_id));
  if (filter.status)      list = list.filter(t => t.status === filter.status);
  return list
    .sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0)
    .map(t => enrichTs(t, db));
}

function getTimesheet(id) {
  const db = readDb();
  const ts = db.timesheets.find(t => t.id === parseInt(id));
  return enrichTs(ts || null, db);
}

function createTimesheet(data) {
  const db = readDb();
  const id = nextId(db, 'timesheets');
  const ts = {
    id,
    employee_id:      data.employee_id,
    job_id:           data.job_id || null,
    date:             data.date,
    hours_worked:     parseFloat(data.hours_worked),
    break_minutes:    parseInt(data.break_minutes) || 0,
    notes:            data.notes || null,
    status:           'draft',
    rejection_reason: null,
    submitted_at:     null,
    reviewed_at:      null,
    reviewed_by:      null,
    created_at:       now(),
    updated_at:       now(),
  };
  db.timesheets.push(ts);
  writeDb(db);
  return enrichTs(ts, db);
}

function updateTimesheet(id, data) {
  const db = readDb();
  const ts = db.timesheets.find(t => t.id === parseInt(id));
  if (!ts) return null;
  if (data.job_id !== undefined)           ts.job_id           = data.job_id || null;
  if (data.date !== undefined)             ts.date             = data.date;
  if (data.hours_worked !== undefined)     ts.hours_worked     = parseFloat(data.hours_worked);
  if (data.break_minutes !== undefined)    ts.break_minutes    = parseInt(data.break_minutes);
  if (data.notes !== undefined)            ts.notes            = data.notes;
  if (data.status !== undefined)           ts.status           = data.status;
  if (data.rejection_reason !== undefined) ts.rejection_reason = data.rejection_reason;
  if (data.submitted_at !== undefined)     ts.submitted_at     = data.submitted_at;
  if (data.reviewed_at !== undefined)      ts.reviewed_at      = data.reviewed_at;
  if (data.reviewed_by !== undefined)      ts.reviewed_by      = data.reviewed_by;
  ts.updated_at = now();
  writeDb(db);
  return enrichTs(ts, db);
}

function deleteTimesheet(id) {
  const db  = readDb();
  const idx = db.timesheets.findIndex(t => t.id === parseInt(id));
  if (idx === -1) return false;
  db.timesheets.splice(idx, 1);
  writeDb(db);
  return true;
}

// ── Stats ─────────────────────────────────────────────────────────────────────

function getTimesheetStats(employeeId, isAdmin = false) {
  const db = readDb();

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekStartStr = weekStart.toISOString().split('T')[0];

  const hoursThisWeek = db.timesheets
    .filter(t => t.employee_id === parseInt(employeeId) && t.status !== 'rejected' && t.date >= weekStartStr)
    .reduce((s, t) => s + t.hours_worked, 0);

  const pendingCount = db.timesheets
    .filter(t => t.employee_id === parseInt(employeeId) && t.status === 'submitted').length;

  const approvedCount = db.timesheets
    .filter(t => t.employee_id === parseInt(employeeId) && t.status === 'approved').length;

  const result = { hoursThisWeek, pendingCount, approvedCount };

  if (isAdmin) {
    result.pendingApproval = db.timesheets.filter(t => t.status === 'submitted').length;
    const monthStart = new Date();
    monthStart.setDate(1);
    const monthStartStr = monthStart.toISOString().split('T')[0];
    result.totalHoursMonth = db.timesheets
      .filter(t => t.status === 'approved' && t.date >= monthStartStr)
      .reduce((s, t) => s + t.hours_worked, 0);
  }

  return result;
}

module.exports = {
  readDb, writeDb,
  getUsers, getUser, getUserRaw, getUserByEmail, createUser, updateUser,
  getJobs,  getJob,  createJob,  updateJob,  deleteJob,
  getTimesheets, getTimesheet, createTimesheet, updateTimesheet, deleteTimesheet,
  getTimesheetStats,
};
