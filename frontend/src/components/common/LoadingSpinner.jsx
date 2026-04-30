import React from 'react';

export default function LoadingSpinner({ fullPage = false, message = 'Loading...' }) {
  if (fullPage) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        minHeight: '60vh', gap: '16px', color: 'var(--gray-500)',
      }}>
        <div className="spinner spinner-lg" />
        <p style={{ margin: 0, color: 'var(--gray-500)' }}>{message}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '24px', justifyContent: 'center' }}>
      <div className="spinner" />
      <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{message}</span>
    </div>
  );
}
