import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../common/Toast';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim()) { setError('Email is required'); return; }
    if (!password) { setError('Password is required'); return; }

    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function quickLogin(e, em) {
    e.preventDefault();
    setEmail(em);
    setPassword('password123');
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
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: '3rem', marginBottom: 8 }}>🌱</div>
          <h1 style={{ color: 'var(--white)', fontSize: '2rem', fontWeight: 800, margin: 0 }}>GreenScape</h1>
          <p style={{ color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>Employee Portal</p>
        </div>

        {/* Card */}
        <div style={{
          background: 'var(--white)',
          borderRadius: 'var(--radius-xl)',
          padding: '32px',
          boxShadow: 'var(--shadow-lg)',
        }}>
          <h2 style={{ marginBottom: 24, fontSize: '1.25rem' }}>Sign In</h2>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 20 }}>
              <span>⚠</span><span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label required">Email Address</label>
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@greenscape.com"
                autoComplete="email"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label required">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: '1rem',
                  }}
                  tabIndex={-1}
                >
                  {showPass ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <div style={{ textAlign: 'right', marginTop: -8 }}>
              <Link to="/forgot-password" style={{ color: 'var(--green-700)', fontSize: '0.85rem', fontWeight: 500 }}>
                Forgot password?
              </Link>
            </div>

            <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading} style={{ marginTop: 4 }}>
              {loading ? <><span className="spinner spinner-sm" /> Signing in...</> : 'Sign In'}
            </button>
          </form>

          {/* Quick login demo */}
          <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--gray-200)' }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)', textAlign: 'center', marginBottom: 12 }}>
              DEMO QUICK LOGIN
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { label: '👔 Admin', email: 'marcus@greenscape.com' },
                { label: '🌿 Employee', email: 'jake@greenscape.com' },
              ].map((q) => (
                <button
                  key={q.email}
                  type="button"
                  onClick={(e) => quickLogin(e, q.email)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1.5px solid var(--gray-300)',
                    background: 'var(--gray-50)',
                    color: 'var(--gray-700)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                  onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--green-500)'}
                  onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--gray-300)'}
                >
                  {q.label}
                </button>
              ))}
            </div>
            <p style={{ fontSize: '0.7rem', color: 'var(--gray-400)', textAlign: 'center', marginTop: 8 }}>
              All demo accounts use: password123
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
