require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const authRoutes       = require('./routes/auth');
const userRoutes       = require('./routes/users');
const jobRoutes        = require('./routes/jobs');
const timesheetRoutes  = require('./routes/timesheets');

const app  = express();
const PORT = process.env.PORT || 5000;

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://landscaping-portal.onrender.com',
];
app.use(cors({
  origin: (origin, cb) => {
    // Allow same-origin requests (origin is undefined) and whitelisted origins
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
}));
app.use(express.json());

app.use('/api/auth',       authRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/jobs',       jobRoutes);
app.use('/api/timesheets', timesheetRoutes);

app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ============================================
// SERVE BUILT REACT FRONTEND IN PRODUCTION
// ============================================
const path = require('path');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });
}

app.listen(PORT, () =>
  console.log(`GreenScape Portal backend → http://localhost:${PORT}`)
);
