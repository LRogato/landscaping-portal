import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './components/common/Toast';

import AppLayout from './components/Layout/AppLayout';
import Login from './components/Auth/Login';
import ForgotPassword from './components/Auth/ForgotPassword';
import EmployeeDashboard from './components/Dashboard/EmployeeDashboard';
import AdminDashboard from './components/Dashboard/AdminDashboard';
import JobBoard from './components/Jobs/JobBoard';
import JobDetail from './components/Jobs/JobDetail';
import JobForm from './components/Jobs/JobForm';
import MyJobs from './components/Jobs/MyJobs';
import TimesheetList from './components/Timesheets/TimesheetList';
import AdminTimesheets from './components/Admin/AdminTimesheets';
import AdminUsers from './components/Admin/AdminUsers';
import LoadingSpinner from './components/common/LoadingSpinner';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner fullPage message="Loading portal..." />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function AdminRoute({ children }) {
  const { user, isAdmin } = useAuth();
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}

function Dashboard() {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminDashboard /> : <EmployeeDashboard />;
}

function AppRoutes() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/forgot-password"
        element={user ? <Navigate to="/" replace /> : <ForgotPassword />}
      />

      {/* Protected routes */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />

        {/* Jobs */}
        <Route path="/jobs" element={<JobBoard />} />
        <Route path="/jobs/new" element={<AdminRoute><JobForm /></AdminRoute>} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/jobs/:id/edit" element={<AdminRoute><JobForm /></AdminRoute>} />

        {/* My jobs (employees) */}
        <Route path="/my-jobs" element={<MyJobs />} />

        {/* Timesheets */}
        <Route path="/timesheets" element={<TimesheetList />} />
        <Route path="/timesheets/new" element={<TimesheetList />} />

        {/* Admin */}
        <Route path="/admin/timesheets" element={<AdminRoute><AdminTimesheets /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </AuthProvider>
  );
}
