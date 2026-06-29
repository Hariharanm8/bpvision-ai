'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    // Demo: any credentials work
    await new Promise(r => setTimeout(r, 1000));
    if (email && password) {
      router.push('/');
    } else {
      setError('Please enter your email and password.');
    }
    setLoading(false);
  };

  const handleGuest = () => router.push('/');

  return (
    <div className="auth-page">
      {/* Animated background */}
      <div className="auth-bg">
        <div className="auth-wave" />
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
      </div>

      <div className="auth-container">
        {/* Logo */}
        <div className="auth-logo animate-fade-in">
          <span className="auth-logo-icon animate-heartbeat">❤️</span>
          <h1 className="auth-logo-title">BPVision <span className="gradient-text">AI</span></h1>
          <p className="auth-logo-sub">Your Personal Blood Pressure Companion</p>
        </div>

        {/* Card */}
        <div className="auth-card animate-scale-in">
          <h2 className="auth-card-title">Welcome back</h2>
          <p className="text-muted" style={{ marginBottom: '2rem' }}>Sign in to view your health dashboard</p>

          {error && (
            <div className="alert alert-danger animate-fade-in" style={{ marginBottom: '1.5rem' }}>
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="auth-form">
            <div className="form-group">
              <label className="form-label" htmlFor="email">📧 Email Address</label>
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="your@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">🔒 Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  style={{ paddingRight: '3.5rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}
                  aria-label="Toggle password visibility"
                >
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
              <div style={{ textAlign: 'right', marginTop: '0.4rem' }}>
                <Link href="/forgot-password" style={{ fontSize: '0.9rem', color: 'var(--color-primary)' }}>
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', height: '56px', fontSize: 'var(--font-size-lg)', marginTop: '0.5rem' }}
            >
              {loading ? <span className="animate-spin" style={{ display: 'inline-block' }}>⏳</span> : '→ Sign In'}
            </button>
          </form>

          <div className="auth-divider">
            <span>or continue with</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button
              className="btn btn-outline"
              style={{ height: '52px', fontSize: 'var(--font-size-base)' }}
              onClick={handleGuest}
            >
              🔵 Sign in with Google
            </button>
            <button
              className="btn btn-outline"
              style={{ height: '52px', fontSize: 'var(--font-size-base)' }}
              onClick={handleGuest}
            >
              🍎 Sign in with Apple
            </button>
            <button
              onClick={handleGuest}
              className="btn btn-ghost"
              style={{ height: '52px', fontSize: 'var(--font-size-base)', color: 'var(--color-text-muted)' }}
            >
              Continue as Guest (Demo Mode)
            </button>
          </div>

          <p className="text-center text-muted" style={{ marginTop: '1.5rem', fontSize: 'var(--font-size-sm)' }}>
            Don&apos;t have an account?{' '}
            <Link href="/register" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
              Create Account
            </Link>
          </p>
        </div>

        <p className="auth-disclaimer">
          🔒 Your health data is encrypted and private. BPVision AI does not share your data with third parties.
        </p>
      </div>
    </div>
  );
}
