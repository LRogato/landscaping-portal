import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const NAV_ITEMS_EMPLOYEE = [
  { to: '/',            icon: '⊞', label: 'Dashboard' },
  { to: '/jobs',        icon: '🌿', label: 'Job Board' },
  { to: '/my-jobs',     icon: '📋', label: 'My Jobs' },
  { to: '/timesheets',  icon: '⏱', label: 'Timesheets' },
];

const NAV_ITEMS_ADMIN = [
  { to: '/',                  icon: '⊞', label: 'Dashboard' },
  { to: '/jobs',              icon: '🌿', label: 'All Jobs' },
  { to: '/timesheets',        icon: '⏱', label: 'Timesheets' },
  { to: '/admin/timesheets',  icon: '✅', label: 'Approvals' },
  { to: '/admin/users',       icon: '👥', label: 'Employees' },
];

function getInitials(name = '') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = isAdmin ? NAV_ITEMS_ADMIN : NAV_ITEMS_EMPLOYEE;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <aside style={{
      width: collapsed ? 64 : 240,
      minHeight: '100vh',
      background: 'var(--green-900)',
      display: 'flex',
      flexDirection: 'column',
      transition: 'width 0.2s ease',
      flexShrink: 0,
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      {/* Logo */}
      <div style={{
        padding: collapsed ? '20px 0' : '20px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        gap: 8,
      }}>
        {!collapsed && (
          <div style={{ color: 'var(--white)' }}>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, lineHeight: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '1.4rem' }}>🌱</span>
              GreenScape
            </div>
            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>Employee Portal</div>
          </div>
        )}
        {collapsed && <span style={{ fontSize: '1.4rem' }}>🌱</span>}
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: 'none',
            color: 'var(--white)',
            width: 28, height: 28,
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: '0.8rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: collapsed ? '10px 0' : '10px 12px',
              borderRadius: 8,
              color: isActive ? 'var(--white)' : 'rgba(255,255,255,0.65)',
              background: isActive ? 'rgba(255,255,255,0.15)' : 'transparent',
              fontWeight: isActive ? 600 : 400,
              fontSize: '0.875rem',
              textDecoration: 'none',
              transition: 'all 0.15s',
              justifyContent: collapsed ? 'center' : 'flex-start',
            })}
            title={collapsed ? item.label : undefined}
          >
            <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>{item.icon}</span>
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User profile */}
      <div style={{
        padding: collapsed ? '12px 8px' : '12px 16px',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        justifyContent: collapsed ? 'center' : 'flex-start',
      }}>
        <div
          className="avatar avatar-sm"
          style={{ background: user?.avatar_color || 'var(--green-600)', flexShrink: 0 }}
        >
          {getInitials(user?.name)}
        </div>
        {!collapsed && (
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ color: 'var(--white)', fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.name}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem' }}>
              {user?.role}
            </div>
          </div>
        )}
        {!collapsed && (
          <button
            onClick={handleLogout}
            title="Logout"
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: 'rgba(255,255,255,0.7)',
              width: 28, height: 28,
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: '0.9rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            ⏻
          </button>
        )}
      </div>
    </aside>
  );
}
