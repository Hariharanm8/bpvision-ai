'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  authSignIn, authSignUp, getSessionUser,
  webAuthnSignIn, webAuthnRegister, biometricAvailable, hasRegisteredBiometrics,
} from '@/lib/auth';

// ── Icons ─────────────────────────────────────────────────────────────────────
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

// Fingerprint icon (SVG)
function FingerprintIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1C6.477 1 2 5.477 2 11v2"/>
      <path d="M12 1c5.523 0 10 4.477 10 10v2"/>
      <path d="M7 11a5 5 0 0 1 10 0"/>
      <path d="M9 11v1a3 3 0 0 0 6 0v-1"/>
      <path d="M12 14v5"/>
      <path d="M8 17.5a7 7 0 0 0 8 0"/>
    </svg>
  );
}

// Face scan icon (SVG)
function FaceIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="8" height="5" rx="1"/>
      <rect x="14" y="2" width="8" height="5" rx="1"/>
      <rect x="2" y="17" width="8" height="5" rx="1"/>
      <rect x="14" y="17" width="8" height="5" rx="1"/>
      <circle cx="12" cy="12" r="6"/>
      <path d="M9 10h.01M15 10h.01"/>
      <path d="M9.5 14.5s.833 1 2.5 1 2.5-1 2.5-1"/>
    </svg>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function LoginPage() {
  const router = useRouter();
  const [mode,         setMode]         = useState<'signin' | 'signup'>('signin');
  const [name,         setName]         = useState('');
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [showPass,     setShowPass]     = useState(false);
  const [error,        setError]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioRegistered,setBioRegistered]= useState(false);
  const [bioLoading,   setBioLoading]   = useState(false);
  const [showBioSetup, setShowBioSetup] = useState(false);
  const [justLoggedIn, setJustLoggedIn] = useState(false);

  useEffect(() => {
    if (getSessionUser()) router.replace('/');
    // Check biometric availability
    biometricAvailable().then(avail => {
      setBioAvailable(avail);
      setBioRegistered(hasRegisteredBiometrics());
    });
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    await new Promise(r => setTimeout(r, 300));

    if (mode === 'signup') {
      const { user, error: err } = authSignUp(name, email, password);
      if (err) { setError(err); setLoading(false); return; }
      // Offer biometric setup for new accounts
      if (user && bioAvailable) { setShowBioSetup(true); setLoading(false); return; }
    } else {
      const { error: err } = authSignIn(email, password);
      if (err) { setError(err); setLoading(false); return; }
      // Offer biometric setup if not yet registered
      if (bioAvailable && !bioRegistered) {
        setJustLoggedIn(true);
        setShowBioSetup(true);
        setLoading(false);
        return;
      }
    }
    router.push('/');
  }

  async function handleBiometricLogin() {
    setBioLoading(true);
    setError('');
    const { error: err } = await webAuthnSignIn();
    setBioLoading(false);
    if (err) { setError(err); return; }
    router.push('/');
  }

  async function handleBiometricSetup() {
    setBioLoading(true);
    const user = getSessionUser();
    if (!user) { router.push('/'); return; }
    const { error: err } = await webAuthnRegister(user);
    setBioLoading(false);
    if (err) { setError(err); }
    router.push('/');
  }

  const switchMode = (m: 'signin' | 'signup') => {
    setMode(m); setError('');
    setName(''); setEmail(''); setPassword('');
    setShowBioSetup(false); setJustLoggedIn(false);
  };

  // ── Biometric setup prompt screen ─────────────────────────────────────────
  if (showBioSetup) {
    return (
      <div className="auth-page">
        <div className="auth-bg">
          <div className="auth-orb auth-orb-1" />
          <div className="auth-orb auth-orb-2" />
        </div>
        <div className="auth-container">
          <div className="auth-logo">
            <span className="auth-logo-icon">❤️</span>
            <h1 className="auth-logo-title gradient-text">BPVision AI</h1>
          </div>
          <div className="auth-card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔐</div>
            <h2 style={{ marginBottom: '0.5rem' }}>Enable Biometric Login</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', fontSize: 'var(--font-size-sm)' }}>
              {justLoggedIn
                ? 'You\'re signed in! Set up fingerprint or face recognition for faster login next time.'
                : 'Set up fingerprint or face recognition to log in instantly — no password needed.'
              }
            </p>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <div className="bio-feature-chip">
                <FingerprintIcon />
                <span>Fingerprint</span>
              </div>
              <div className="bio-feature-chip">
                <FaceIcon />
                <span>Face ID / Hello</span>
              </div>
            </div>

            {error && (
              <div className="bio-error">{error}</div>
            )}

            <button
              id="setup-biometric-btn"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.875rem', fontSize: 'var(--font-size-base)', marginBottom: '0.75rem' }}
              onClick={handleBiometricSetup}
              disabled={bioLoading}
            >
              {bioLoading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <span className="ocr-spinner" /> Waiting for biometric…
                </span>
              ) : (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <FingerprintIcon /> Enable Now
                </span>
              )}
            </button>
            <button
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={() => router.push('/')}
            >
              Skip for now
            </button>
            <p style={{ fontSize: '0.78rem', color: 'var(--color-text-subtle)', marginTop: '1rem' }}>
              Your biometric data never leaves this device. It's processed entirely by your phone or computer's secure chip.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── Main login/signup form ─────────────────────────────────────────────────
  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-wave" />
      </div>

      <div className="auth-container">
        <div className="auth-logo">
          <span className="auth-logo-icon">❤️</span>
          <h1 className="auth-logo-title gradient-text">BPVision AI</h1>
          <p className="auth-logo-sub">Intelligent Blood Pressure Monitoring</p>
        </div>

        <div className="auth-card">
          <div className="tab-bar" style={{ marginBottom: '2rem' }}>
            <button id="tab-signin" className={`tab-btn ${mode === 'signin' ? 'tab-btn-active' : ''}`}
              onClick={() => switchMode('signin')} type="button">Sign In</button>
            <button id="tab-signup" className={`tab-btn ${mode === 'signup' ? 'tab-btn-active' : ''}`}
              onClick={() => switchMode('signup')} type="button">Create Account</button>
          </div>

          <h2 className="auth-card-title">
            {mode === 'signin' ? 'Welcome back 👋' : 'Join BPVision AI 🩺'}
          </h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', fontSize: 'var(--font-size-sm)' }}>
            {mode === 'signin'
              ? 'Sign in to access your personal health records.'
              : 'Create your private account. Your data stays yours.'}
          </p>

          {/* ── Biometric quick-login (sign-in only, if cred registered) ── */}
          {mode === 'signin' && bioAvailable && bioRegistered && (
            <div style={{ marginBottom: '1.5rem' }}>
              <button
                id="biometric-login-btn"
                className="btn-biometric"
                onClick={handleBiometricLogin}
                disabled={bioLoading}
              >
                {bioLoading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="ocr-spinner" /> Verifying…
                  </span>
                ) : (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <FingerprintIcon />
                    <span>Sign In with Fingerprint / Face</span>
                    <FaceIcon />
                  </span>
                )}
              </button>
              <div className="auth-divider"><span>or use password</span></div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'signup' && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-name">Full Name</label>
                <input id="auth-name" className="form-input" type="text"
                  placeholder="e.g. Hari Haran" value={name}
                  onChange={e => setName(e.target.value)} autoComplete="name" required />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">Email Address</label>
              <input id="auth-email" className="form-input" type="email"
                placeholder="you@example.com" value={email}
                onChange={e => setEmail(e.target.value)} autoComplete="email" required />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="auth-password" className="form-input"
                  type={showPass ? 'text' : 'password'}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                  value={password} onChange={e => setPassword(e.target.value)}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  style={{ paddingRight: '3rem' }} required
                />
                <button type="button" id="toggle-password"
                  onClick={() => setShowPass(v => !v)}
                  title={showPass ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute', right: '0.875rem', top: '50%',
                    transform: 'translateY(-50%)', background: 'none', border: 'none',
                    cursor: 'pointer', color: 'var(--color-text-muted)',
                    display: 'flex', alignItems: 'center', padding: '0.25rem', borderRadius: '4px',
                    transition: 'color 150ms ease',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'var(--color-primary)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-text-muted)')}
                >
                  {showPass ? <EyeClosed /> : <EyeOpen />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{
                background: 'var(--color-crisis-bg)', border: '1px solid rgba(220,38,38,0.3)',
                borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem',
                color: 'var(--color-crisis)', fontSize: 'var(--font-size-sm)',
                display: 'flex', alignItems: 'center', gap: '0.5rem',
              }}>
                ⚠️ {error}
              </div>
            )}

            <button id="auth-submit" type="submit" className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', marginTop: '0.5rem', fontSize: 'var(--font-size-base)', padding: '0.875rem' }}>
              {loading ? '…' : mode === 'signin' ? '→ Sign In' : '→ Create Account'}
            </button>
          </form>

          {/* Biometric sign-up hint */}
          {mode === 'signup' && bioAvailable && (
            <div className="bio-hint">
              <FingerprintIcon />
              <span>After creating your account, you can enable fingerprint / face login.</span>
            </div>
          )}

          <p style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>
            {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button type="button"
              onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
              style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', fontWeight: 700, fontSize: 'inherit' }}>
              {mode === 'signin' ? 'Create one →' : 'Sign In →'}
            </button>
          </p>
        </div>

        <p className="auth-disclaimer">
          🔒 Your data is stored privately on this device. The first account created becomes the admin.
          <br />
          ⚕️ For informational use only — not a substitute for medical advice.
        </p>
      </div>
    </div>
  );
}
