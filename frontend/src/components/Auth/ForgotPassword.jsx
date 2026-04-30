import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../utils/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim()) { setError('Email is required'); return; }
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(email)) { setError('Please enter a valid email address'); return; }

    setLoading(true);
    setError('');
    try {
      const { data } = await authApi.forgotPassword(email.trim());
      setMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, var(--green-900) 0%, var(--green-700) 50%, var(--green-500) 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
    }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: '3rem', marginBottom: 8 }}>🌱</div>
          <h1 style={{ color: 'var(--white)', fontSize: '2rem', fontWeight: 800, margin: 0 }}>GreenScape</h1>
        </div>

        <div style={{ background: 'var(--white)', borderRadius: 'var(--radius-xl)', padding: '32px', boxShadow: 'var(--shadow-lg)' }}>
          <h2 style={{ marginBottom: 8 }}>Reset Password</h2>
          <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', marginBottom: 24 }}>
            Enter your email and we'll send you reset instructions.
          </p>

          {message ? (
            <div>
              <div className="alert alert-success" style={{ marginBottom: 24 }}>
                <span>✓</span><span>{message}</span>
              </div>
              <Link to="/login" className="btn btn-primary w-full" style={{ display: 'flex', justifyContent: 'center' }}>
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {error && (
                <div className="alert alert-error"><span>⚠</span><span>{error}</span></div>
              )}
              <div className="form-group">
                <label className="form-label required">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@greenscape.com"
                  autoFocus
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
                {loading ? <><span className="spinner spinner-sm" /> Sending...</> : 'Send Reset Instructions'}
              </button>
              <Link to="/login" style={{ textAlign: 'center', color: 'var(--green-700)', fontSize: '0.875rem', fontWeight: 500 }}>
                ← Back to Sign In
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
