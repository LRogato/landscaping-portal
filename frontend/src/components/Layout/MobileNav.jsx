import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const EMPLOYEE_TABS = [
  { to: '/',           icon: '⊞', label: 'Home' },
  { to: '/jobs',       icon: '🌿', label: 'Jobs' },
  { to: '/my-jobs',    icon: '📋', label: 'My Jobs' },
  { to: '/timesheets', icon: '⏱', label: 'Time' },
];

const ADMIN_TABS = [
  { to: '/',                 icon: '⊞', label: 'Home' },
  { to: '/jobs',             icon: '🌿', label: 'Jobs' },
  { to: '/admin/timesheets', icon: '✅', label: 'Approve' },
  { to: '/admin/users',      icon: '👥', label: 'Team' },
];

export default function MobileNav() {
  const { isAdmin } = useAuth();
  const tabs = isAdmin ? ADMIN_TABS : EMPLOYEE_TABS;

  return (
    <nav style={{
      position: 'fixed',
      bottom: 0, left: 0, right: 0,
      height: 'var(--mobile-nav-height)',
      background: 'var(--white)',
      borderTop: '1px solid var(--gray-200)',
      display: 'flex',
      zIndex: 200,
      boxShadow: '0 -2px 12px rgba(0,0,0,0.08)',
    }}>
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.to === '/'}
          style={({ isActive }) => ({
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 3,
            color: isActive ? 'var(--green-800)' : 'var(--gray-500)',
            textDecoration: 'none',
            fontSize: '0.65rem',
            fontWeight: isActive ? 700 : 400,
            transition: 'color 0.15s',
          })}
        >
          <span style={{ fontSize: '1.3rem', lineHeight: 1 }}>{tab.icon}</span>
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
