require('dotenv').config();
const bcrypt = require('bcryptjs');
const fs     = require('fs');
const path   = require('path');
const { writeDb, createUser, createJob, createTimesheet, readDb } = require('./store');

// ── Wipe existing data ────────────────────────────────────────────────────────
writeDb({ sequences: { users: 0, jobs: 0, timesheets: 0 }, users: [], jobs: [], timesheets: [] });
console.log('🌱 Seeding GreenScape database…\n');

const SALT   = 10;
const PASS   = 'password123';
const COLORS = ['#1B5E20','#2E7D32','#388E3C','#558B2F','#33691E','#1565C0','#0D47A1','#4527A0','#6A1B9A','#880E4F'];

// ── Users ─────────────────────────────────────────────────────────────────────
const USERS = [
  { name:'Marcus Webb',   email:'marcus@greenscape.com',  role:'admin',    phone:'555-0101', position:'Operations Manager', hire_date:'2018-03-15' },
  { name:'Diana Torres',  email:'diana@greenscape.com',   role:'admin',    phone:'555-0102', position:'Field Supervisor',   hire_date:'2019-07-01' },
  { name:'Jake Hartley',  email:'jake@greenscape.com',    role:'employee', phone:'555-0103', position:'Lead Landscaper',    hire_date:'2020-04-10' },
  { name:'Priya Nair',    email:'priya@greenscape.com',   role:'employee', phone:'555-0104', position:'Landscaper',         hire_date:'2021-02-22' },
  { name:'Connor Walsh',  email:'connor@greenscape.com',  role:'employee', phone:'555-0105', position:'Landscaper',         hire_date:'2021-06-14' },
  { name:'Sofia Reyes',   email:'sofia@greenscape.com',   role:'employee', phone:'555-0106', position:'Irrigation Tech',    hire_date:'2022-01-03' },
  { name:'Derek Johnson', email:'derek@greenscape.com',   role:'employee', phone:'555-0107', position:'Equipment Operator', hire_date:'2022-05-20' },
  { name:'Amy Chen',      email:'amy@greenscape.com',     role:'employee', phone:'555-0108', position:'Horticulturist',     hire_date:'2022-09-08' },
  { name:'Luis Mendez',   email:'luis@greenscape.com',    role:'employee', phone:'555-0109', position:'Landscaper',         hire_date:'2023-03-17' },
  { name:'Tara Singh',    email:'tara@greenscape.com',    role:'employee', phone:'555-0110', position:'Grounds Maintenance', hire_date:'2023-07-25' },
];

const createdUsers = [];
for (let i = 0; i < USERS.length; i++) {
  const u = USERS[i];
  const user = createUser({ ...u, password_hash: bcrypt.hashSync(PASS, SALT), avatar_color: COLORS[i] });
  createdUsers.push(user);
  console.log(`  👤 ${u.role.padEnd(8)} ${u.name} — ${u.email}`);
}

const adminId  = createdUsers[0].id;
const admin2Id = createdUsers[1].id;
const empIds   = createdUsers.slice(2).map(u => u.id);

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt    = d => d.toISOString().split('T')[0];
const fmtDt  = d => d.toISOString().replace('T',' ').substring(0,19);
const shift  = n => { const d = new Date(); d.setDate(d.getDate()+n); return d; };

// ── Jobs ──────────────────────────────────────────────────────────────────────
console.log('');
const JOBS = [
  { title:'Lawn Mowing & Edging — Riverside Estates',  location:'142 Riverside Dr, Springfield',       date:fmt(shift(2)),  estimated_hours:4,  description:'Weekly mow and edge. Front and back yard. Leave clippings bagged.',                           status:'open',        priority:'medium', created_by:adminId,  assigned_to:null },
  { title:'Spring Mulching — Oakwood Community Center', location:'500 Oakwood Blvd, Springfield',       date:fmt(shift(3)),  estimated_hours:8,  description:'Apply 3-inch cedar mulch to all 12 flower beds. Delivery at 7 AM.',                            status:'open',        priority:'high',   created_by:adminId,  assigned_to:null },
  { title:'Irrigation Repair — Maple Commons',          location:'88 Maple Commons Way, Lakeside',      date:fmt(shift(1)),  estimated_hours:3,  description:'Zone 4 broken head on back lawn. Inspect zones 3-6. Check timer.',                             status:'open',        priority:'high',   created_by:admin2Id, assigned_to:null },
  { title:'Hedge Trimming — Sunset Ridge HOA',          location:'1200 Sunset Ridge Circle, Lakeside',  date:fmt(shift(5)),  estimated_hours:6,  description:'Trim perimeter boxwood hedges to 4 ft. Collect all clippings. Access code: 4821.',             status:'open',        priority:'medium', created_by:adminId,  assigned_to:null },
  { title:'Tree Pruning — Downtown Plaza',              location:'10 Main St, Downtown Springfield',    date:fmt(shift(7)),  estimated_hours:5,  description:'Prune 8 ornamental pear trees. Remove crossing branches and deadwood. Boom lift reserved.',    status:'open',        priority:'medium', created_by:adminId,  assigned_to:null },
  { title:'Sod Installation — Greenfield Residence',    location:'34 Clover Lane, Greenfield',          date:fmt(shift(0)),  estimated_hours:10, description:'Install 800 sq ft of Kentucky bluegrass sod. Sod arrives 8 AM. Grade soil before laying.',      status:'in_progress', priority:'high',   created_by:adminId,  assigned_to:empIds[0] },
  { title:'Fertilization — Pineview Subdivision',       location:'900-950 Pineview Dr, Lakeside',       date:fmt(shift(-1)), estimated_hours:5,  description:'Apply spring fertilizer 10-10-10 to 6 properties. Accounts #101-106.',                         status:'in_progress', priority:'medium', created_by:admin2Id, assigned_to:empIds[2] },
  { title:'Seasonal Cleanup — Harborview Condos',       location:'200 Harbor View Rd, Springfield',     date:fmt(shift(-2)), estimated_hours:12, description:'Spring cleanup: rake, prune ornamental grasses, bed clean-out, pre-emergent. Team of 3.',        status:'in_progress', priority:'medium', created_by:adminId,  assigned_to:empIds[1] },
  { title:'Weed Control — Mountain View Park',          location:'675 Mountain View Blvd, Springfield', date:fmt(shift(-3)), estimated_hours:4,  description:'Hand-pull and spot-spray all weeds in entrance flower beds. Glyphosate-free spray only.',        status:'completed',   priority:'low',    created_by:admin2Id, assigned_to:empIds[3] },
  { title:'Lawn Aeration — Heritage Golf Course',       location:'1 Golf Course Lane, Heritage Hills',  date:fmt(shift(-5)), estimated_hours:8,  description:'Core aeration of fairways 1-9. Flag all sprinkler heads first. Seed lightly after.',            status:'completed',   priority:'high',   created_by:adminId,  assigned_to:empIds[4] },
  { title:'Landscape Install — Peterson Residence',     location:'55 Birchwood Court, Greenfield',      date:fmt(shift(-7)), estimated_hours:16, description:'Full install per design plan: 15 shrubs, 30 perennials, 2 ornamental trees. Irrigation hookup.', status:'completed',   priority:'high',   created_by:adminId,  assigned_to:empIds[0] },
  { title:'Leaf Removal — Lakeshore Estates',           location:'300-380 Lakeshore Dr, Lakeside',      date:fmt(shift(10)), estimated_hours:7,  description:'Leaf removal for 6 lakeside properties. Blow, rake, and bag all leaves.',                       status:'open',        priority:'medium', created_by:adminId,  assigned_to:null },
  { title:'Snow Prep — Commercial District',            location:'Various — Downtown Business District', date:fmt(shift(14)), estimated_hours:3,  description:'Walk-through of 8 commercial accounts. Identify hazards, check salt storage.',                  status:'open',        priority:'low',    created_by:admin2Id, assigned_to:null },
  { title:'Power Washing — Riverside Shopping Center',  location:'450 Commerce Way, Springfield',       date:fmt(shift(-4)), estimated_hours:6,  description:'Power wash all exterior walkways and loading dock. Use eco-friendly detergent.',                 status:'completed',   priority:'medium', created_by:adminId,  assigned_to:empIds[5] },
  { title:'Planting Annuals — City Hall Courtyard',     location:'1 City Hall Plaza, Springfield',      date:fmt(shift(4)),  estimated_hours:5,  description:'Plant 200 mixed annuals in courtyard planters. Coordinate with security for access.',            status:'open',        priority:'medium', created_by:admin2Id, assigned_to:null },
];

const createdJobs = [];
for (const j of JOBS) {
  const job = createJob(j);
  createdJobs.push(job);
  console.log(`  🌿 [${j.status.padEnd(11)}] ${j.title}`);
}

// ── Timesheets ────────────────────────────────────────────────────────────────
console.log('');
const TS = [
  { employee_id:empIds[0], job_id:createdJobs[10].id, date:fmt(shift(-7)), hours_worked:8,  break_minutes:30, notes:'Plant layout and all tree installations on day 1.',                status:'approved',  submitted_at:fmtDt(shift(-6)), reviewed_at:fmtDt(shift(-5)), reviewed_by:adminId },
  { employee_id:empIds[0], job_id:createdJobs[10].id, date:fmt(shift(-6)), hours_worked:8,  break_minutes:30, notes:'Finished shrub and perennial installation, connected irrigation.', status:'approved',  submitted_at:fmtDt(shift(-5)), reviewed_at:fmtDt(shift(-4)), reviewed_by:adminId },
  { employee_id:empIds[0], job_id:createdJobs[5].id,  date:fmt(shift(0)),  hours_worked:6,  break_minutes:30, notes:'Soil graded and first half of sod installed.',                      status:'submitted', submitted_at:fmtDt(shift(0)),  reviewed_at:null,             reviewed_by:null },
  { employee_id:empIds[2], job_id:createdJobs[6].id,  date:fmt(shift(-1)), hours_worked:5,  break_minutes:0,  notes:'Completed fertilization on accounts 101-104.',                      status:'submitted', submitted_at:fmtDt(shift(-1)), reviewed_at:null,             reviewed_by:null },
  { employee_id:empIds[1], job_id:createdJobs[7].id,  date:fmt(shift(-2)), hours_worked:8,  break_minutes:60, notes:'Full team on site. Completed back section and east beds.',           status:'submitted', submitted_at:fmtDt(shift(-2)), reviewed_at:null,             reviewed_by:null },
  { employee_id:empIds[3], job_id:createdJobs[8].id,  date:fmt(shift(-3)), hours_worked:4,  break_minutes:0,  notes:'All weeds removed. Applied eco-spray to gravel areas.',             status:'approved',  submitted_at:fmtDt(shift(-2)), reviewed_at:fmtDt(shift(-1)), reviewed_by:admin2Id },
  { employee_id:empIds[4], job_id:createdJobs[9].id,  date:fmt(shift(-5)), hours_worked:8,  break_minutes:30, notes:'Aerated all 9 fairways. Found 3 sprinkler heads needing repair.',   status:'approved',  submitted_at:fmtDt(shift(-4)), reviewed_at:fmtDt(shift(-3)), reviewed_by:adminId },
  { employee_id:empIds[5], job_id:createdJobs[13].id, date:fmt(shift(-4)), hours_worked:6,  break_minutes:30, notes:'Power washed all walkways and entrance. Loading dock took extra time.',status:'approved', submitted_at:fmtDt(shift(-3)), reviewed_at:fmtDt(shift(-2)), reviewed_by:admin2Id },
  { employee_id:empIds[1], job_id:null,                date:fmt(shift(-9)), hours_worked:2,  break_minutes:0,  notes:'Equipment maintenance and shop cleanup.',                            status:'approved',  submitted_at:fmtDt(shift(-8)), reviewed_at:fmtDt(shift(-7)), reviewed_by:adminId },
  { employee_id:empIds[2], job_id:null,                date:fmt(shift(-8)), hours_worked:3,  break_minutes:0,  notes:'Training on new irrigation controller software.',                   status:'rejected',  submitted_at:fmtDt(shift(-7)), reviewed_at:fmtDt(shift(-6)), reviewed_by:adminId, rejection_reason:'Please specify the job or overhead category for this time entry.' },
  { employee_id:empIds[0], job_id:null,                date:fmt(shift(-1)), hours_worked:2,  break_minutes:0,  notes:'Prep work and loading materials for sod job.',                      status:'draft',     submitted_at:null,             reviewed_at:null,             reviewed_by:null },
  { employee_id:empIds[6], job_id:createdJobs[8].id,  date:fmt(shift(-3)), hours_worked:4,  break_minutes:0,  notes:'Assisted with weed removal at Mountain View Park.',                 status:'submitted', submitted_at:fmtDt(shift(-2)), reviewed_at:null,             reviewed_by:null },
];

for (const t of TS) {
  const ts = createTimesheet(t);
  // Manually patch status/timestamps since createTimesheet always starts as 'draft'
  const { readDb, writeDb } = require('./store');
  const db = readDb();
  const rec = db.timesheets.find(x => x.id === ts.id);
  Object.assign(rec, {
    status: t.status, rejection_reason: t.rejection_reason || null,
    submitted_at: t.submitted_at, reviewed_at: t.reviewed_at, reviewed_by: t.reviewed_by,
  });
  writeDb(db);
  console.log(`  ⏱  [${t.status.padEnd(9)}] ${t.notes?.substring(0,55)}…`);
}

console.log('\n✅ Database seeded successfully!\n');
console.log('─'.repeat(48));
console.log('Demo credentials (all passwords: password123)');
console.log('─'.repeat(48));
console.log('Admin:    marcus@greenscape.com');
console.log('Admin:    diana@greenscape.com');
console.log('Employee: jake@greenscape.com');
console.log('Employee: priya@greenscape.com');
console.log('─'.repeat(48));
