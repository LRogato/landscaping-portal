# 🌱 GreenScape Employee Portal

A full-stack employee management portal for a landscaping company. Built with Node.js/Express backend and React frontend.

---

## Features

### Employee
- Login with email & password (sessions persist via JWT in localStorage)
- Dashboard with assigned jobs, recent timesheets, and weekly hour stats
- Job Board — browse open jobs and claim them with one click
- My Jobs — track assigned jobs, mark them complete, release back to pool
- Timesheets — log hours per day/job, submit for admin approval, view history

### Admin
- Admin Dashboard with full company metrics
- Post, edit, and delete jobs; assign to employees directly
- Manage all employees (add, edit, deactivate)
- Review submitted timesheets — approve or reject with feedback

---

## Tech Stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Backend  | Node.js, Express 4, better-sqlite3      |
| Auth     | JWT (jsonwebtoken), bcryptjs            |
| Frontend | React 18, React Router v6, Vite 5      |
| HTTP     | Axios                                   |
| Database | SQLite (file-based, no server needed)   |
| Styling  | Vanilla CSS (mobile-first, responsive)  |

---

## Quick Start

### 1. Prerequisites
- Node.js 18+ installed

### 2. Install dependencies

```bash
# From the project root
cd backend && npm install
cd ../frontend && npm install
```

Or use the root shortcut:
```bash
npm run install:all
```

### 3. Set up environment

```bash
cp .env.example backend/.env
# Edit backend/.env if you want to change the JWT secret or port
```

### 4. Seed the database (required first time)

```bash
cd backend && npm run seed
```

This creates `backend/portal.db` with 10 sample users, 15 jobs, and 12 timesheet entries.

### 5. Start the app

Open **two terminals**:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev       # uses nodemon for hot-reload
# or: npm start
```
Runs on: http://localhost:5000

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```
Runs on: http://localhost:5173

Open http://localhost:5173 in your browser.

---

## Demo Login Credentials

All accounts use the password: **`password123`**

| Role     | Email                       | Name          |
|----------|-----------------------------|---------------|
| Admin    | marcus@greenscape.com       | Marcus Webb   |
| Admin    | diana@greenscape.com        | Diana Torres  |
| Employee | jake@greenscape.com         | Jake Hartley  |
| Employee | priya@greenscape.com        | Priya Nair    |
| Employee | connor@greenscape.com       | Connor Walsh  |
| Employee | sofia@greenscape.com        | Sofia Reyes   |
| Employee | derek@greenscape.com        | Derek Johnson |
| Employee | amy@greenscape.com          | Amy Chen      |
| Employee | luis@greenscape.com         | Luis Mendez   |
| Employee | tara@greenscape.com         | Tara Singh    |

---

## Project Structure

```
Project 2/
├── backend/
│   ├── server.js           # Express app entry point
│   ├── database.js         # SQLite setup & schema
│   ├── seed.js             # Sample data seeder
│   ├── portal.db           # SQLite database (auto-created)
│   ├── middleware/
│   │   └── auth.js         # JWT authentication middleware
│   └── routes/
│       ├── auth.js         # Login, me, forgot-password
│       ├── users.js        # Employee CRUD
│       ├── jobs.js         # Job CRUD + claim/unclaim
│       └── timesheets.js   # Timesheet CRUD + submit/approve/reject
│
├── frontend/
│   ├── vite.config.js      # Vite config with API proxy
│   ├── index.html
│   └── src/
│       ├── App.jsx         # Root with routing
│       ├── main.jsx        # React entry point
│       ├── index.css       # Global styles & design tokens
│       ├── contexts/
│       │   └── AuthContext.jsx
│       ├── utils/
│       │   └── api.js      # Axios instances for all endpoints
│       └── components/
│           ├── common/     # Toast, Modal, LoadingSpinner
│           ├── Layout/     # AppLayout, Sidebar, MobileNav
│           ├── Auth/       # Login, ForgotPassword
│           ├── Dashboard/  # EmployeeDashboard, AdminDashboard
│           ├── Jobs/       # JobBoard, JobDetail, JobForm, MyJobs
│           ├── Timesheets/ # TimesheetList, TimesheetForm
│           └── Admin/      # AdminTimesheets, AdminUsers
│
├── package.json            # Root scripts
├── .env.example            # Environment variable template
└── README.md
```

---

## API Endpoints

### Auth
| Method | Endpoint                  | Description           |
|--------|---------------------------|-----------------------|
| POST   | /api/auth/login           | Login, returns JWT    |
| GET    | /api/auth/me              | Get current user      |
| POST   | /api/auth/forgot-password | Password reset flow   |
| PUT    | /api/auth/change-password | Change password       |

### Jobs
| Method | Endpoint               | Access        |
|--------|------------------------|---------------|
| GET    | /api/jobs              | All           |
| GET    | /api/jobs/available    | All           |
| GET    | /api/jobs/my           | Employee      |
| GET    | /api/jobs/:id          | All           |
| POST   | /api/jobs              | Admin only    |
| PUT    | /api/jobs/:id          | Admin/Assigned|
| DELETE | /api/jobs/:id          | Admin only    |
| POST   | /api/jobs/:id/claim    | Employee      |
| POST   | /api/jobs/:id/unclaim  | Employee/Admin|

### Timesheets
| Method | Endpoint                      | Access      |
|--------|-------------------------------|-------------|
| GET    | /api/timesheets               | Own/All     |
| GET    | /api/timesheets/stats         | All         |
| POST   | /api/timesheets               | Employee    |
| PUT    | /api/timesheets/:id           | Own (draft) |
| DELETE | /api/timesheets/:id           | Own         |
| POST   | /api/timesheets/:id/submit    | Own         |
| POST   | /api/timesheets/:id/approve   | Admin       |
| POST   | /api/timesheets/:id/reject    | Admin       |

---

## Resetting the Database

To wipe and re-seed all sample data:

```bash
cd backend
node seed.js
```
