'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function getInitials(name: string): string {
  return name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');
}

interface HeaderProps { onMobileMenuToggle?: () => void; }

export default function Header({ onMobileMenuToggle }: HeaderProps) {
  const { user, signOut } = useApp();
  const router = useRouter();

  const [greeting,   setGreeting]   = useState('');
  const [dateStr,    setDateStr]    = useState('');
  const [menuOpen,   setMenuOpen]   = useState(false);

  useEffect(() => {
    setGreeting(getGreeting());
    setDateStr(new Date().toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric',
    }));
  }, []);

  function handleLogout() {
    signOut();
    router.push('/login');
  }

  return (
    <header className="header">
      <div className="header-left" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {/* Hamburger — mobile only */}
        <button
          id="mobile-menu-btn"
          className="header-hamburger"
          onClick={onMobileMenuToggle}
          aria-label="Open navigation menu"
        >
          <span /><span /><span />
        </button>

        <div>
          <h2 className="header-greeting">
            {greeting ? `${greeting}, ${user?.name?.split(' ')[0] ?? 'there'} 👋` : ''}
          </h2>
          <p className="header-date">{dateStr}</p>
        </div>
      </div>

      <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* User chip + dropdown */}
        {user && (
          <div style={{ position: 'relative' }}>
            <button
              id="user-menu-btn"
              className="user-chip"
              onClick={() => setMenuOpen(v => !v)}
              title="Account menu"
            >
              <div className="user-avatar">
                {getInitials(user.name)}
              </div>
              <div>
                <div className="user-chip-name">{user.name}</div>
                <div className="user-chip-role">{user.isAdmin ? '👑 Admin' : 'Member'}</div>
              </div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5"
                style={{ marginLeft: '0.25rem', color: 'var(--color-text-muted)' }}>
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            {menuOpen && (
              <>
                {/* Backdrop */}
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 49 }}
                  onClick={() => setMenuOpen(false)}
                />
                {/* Dropdown */}
                <div style={{
                  position: 'absolute', top: 'calc(100% + 0.5rem)', right: 0,
                  background: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-lg)',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
                  minWidth: '200px',
                  zIndex: 50,
                  overflow: 'hidden',
                  animation: 'fadeIn 150ms ease',
                }}>
                  <div style={{ padding: '1rem', borderBottom: '1px solid var(--color-border)' }}>
                    <div style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)' }}>{user.name}</div>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>{user.email}</div>
                    {user.isAdmin && (
                      <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: '#F59E0B', fontWeight: 600 }}>
                        👑 Administrator
                      </div>
                    )}
                  </div>
                  <div style={{ padding: '0.5rem' }}>
                    <button
                      onClick={() => { router.push('/settings'); setMenuOpen(false); }}
                      style={{
                        width: '100%', textAlign: 'left', background: 'none', border: 'none',
                        padding: '0.625rem 0.75rem', borderRadius: 'var(--radius-md)',
                        color: 'var(--color-text)', cursor: 'pointer', fontSize: 'var(--font-size-sm)',
                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-surface)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      ⚙️ Settings
                    </button>
                    <button
                      id="logout-btn"
                      onClick={handleLogout}
                      style={{
                        width: '100%', textAlign: 'left', background: 'none', border: 'none',
                        padding: '0.625rem 0.75rem', borderRadius: 'var(--radius-md)',
                        color: '#EF4444', cursor: 'pointer', fontSize: 'var(--font-size-sm)',
                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                        fontWeight: 600,
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.1)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      🚪 Sign Out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
