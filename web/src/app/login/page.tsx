'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authSignIn, authSignUp, getSessionUser } from '@/lib/auth';

// ── Eye Icons (SVG, not emoji) ───────────────────────────────────────────────
function EyeOpen() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  );
}

function EyeClosed() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function LoginPage() {
  const router = useRouter();
  const [mode,        setMode]        = useState<'signin' | 'signup'>('signin');
  const [name,        setName]        = useState('');
  const [email,       setEmail]       = useState('');
  const [password,    setPassword]    = useState('');
  const [showPass,    setShowPass]    = useState(false);
  const [error,       setError]       = useState('');
  const [loading,     setLoading]     = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (getSessionUser()) router.replace('/');
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    await new Promise(r => setTimeout(r, 300)); // tiny UX delay

    if (mode === 'signup') {
      const { error: err } = authSignUp(name, email, password);
      if (err) { setError(err); setLoading(false); return; }
    } else {
      const { error: err } = authSignIn(email, password);
      if (err) { setError(err); setLoading(false); return; }
    }

    router.push('/');
  }

  const switchMode = (m: 'signin' | 'signup') => {
    setMode(m);
    setError('');
    setName('');
    setEmail('');
    setPassword('');
  };

  return (
    <div className="auth-page">
      {/* Animated background */}
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-wave" />
      </div>

      <div className="auth-container">
        {/* Logo */}
        <div className="auth-logo">
          <span className="auth-logo-icon">❤️</span>
          <h1 className="auth-logo-title gradient-text">BPVision AI</h1>
          <p className="auth-logo-sub">Intelligent Blood Pressure Monitoring</p>
        </div>

        {/* Card */}
        <div className="auth-card">
          {/* Tab switcher */}
          <div className="tab-bar" style={{ marginBottom: '2rem' }}>
            <button
              id="tab-signin"
              className={`tab-btn ${mode === 'signin' ? 'tab-btn-active' : ''}`}
              onClick={() => switchMode('signin')}
              type="button"
            >
              Sign In
            </button>
            <button
              id="tab-signup"
              className={`tab-btn ${mode === 'signup' ? 'tab-btn-active' : ''}`}
              onClick={() => switchMode('signup')}
              type="button"
            >
              Create Account
            </button>
          </div>

          <h2 className="auth-card-title">
            {mode === 'signin' ? 'Welcome back 👋' : 'Join BPVision AI 🩺'}
          </h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', fontSize: 'var(--font-size-sm)' }}>
            {mode === 'signin'
              ? 'Sign in to access your personal health records.'
              : 'Create your private account. Your data stays yours.'}
          </p>

          <form onSubmit={handleSubmit} className="auth-form">
            {/* Name (signup only) */}
            {mode === 'signup' && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  className="form-input"
                  type="text"
                  placeholder="e.g. Hari Haran"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                className="form-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            {/* Password with eye toggle */}
            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="auth-password"
                  className="form-input"
                  type={showPass ? 'text' : 'password'}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  style={{ paddingRight: '3rem' }}
                  required
                />
                <button
                  type="button"
                  id="toggle-password"
                  onClick={() => setShowPass(v => !v)}
                  title={showPass ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '0.875rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--color-text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.25rem',
                    borderRadius: '4px',
                    transition: 'color 150ms ease',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'var(--color-primary)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-text-muted)')}
                >
                  {showPass ? <EyeClosed /> : <EyeOpen />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: 'var(--color-crisis-bg)',
                border: '1px solid rgba(220,38,38,0.3)',
                borderRadius: 'var(--radius-md)',
                padding: '0.75rem 1rem',
                color: 'var(--color-crisis)',
                fontSize: 'var(--font-size-sm)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}>
                ⚠️ {error}
              </div>
            )}

            {/* Submit */}
            <button
              id="auth-submit"
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', marginTop: '0.5rem', fontSize: 'var(--font-size-base)', padding: '0.875rem' }}
            >
              {loading
                ? '...'
                : mode === 'signin' ? '→ Sign In' : '→ Create Account'}
            </button>
          </form>

          {/* Switch mode link */}
          <p style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>
            {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
              style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', fontWeight: 700, fontSize: 'inherit' }}
            >
              {mode === 'signin' ? 'Create one →' : 'Sign In →'}
            </button>
          </p>
        </div>

        {/* First user note */}
        <p className="auth-disclaimer">
          🔒 Your data is stored privately on this device. The first account created becomes the admin.
          <br />
          ⚕️ For informational use only — not a substitute for medical advice.
        </p>
      </div>
    </div>
  );
}
