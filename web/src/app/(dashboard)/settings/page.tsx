'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';

export default function SettingsPage() {
  const { user, readings, deleteAllReadings, deleteAccount, adminRows, refreshAdmin } = useApp();
  const router = useRouter();

  const [confirmDelete,  setConfirmDelete]  = useState<'readings' | 'account' | null>(null);
  const [confirmText,    setConfirmText]    = useState('');
  const [notification,   setNotification]   = useState('');

  function notify(msg: string) {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  }

  function handleDeleteReadings() {
    if (confirmText !== 'DELETE') return;
    deleteAllReadings();
    setConfirmDelete(null);
    setConfirmText('');
    notify('✅ All readings deleted successfully.');
  }

  function handleDeleteAccount() {
    if (confirmText !== 'DELETE ACCOUNT') return;
    deleteAccount();
    router.replace('/login');
  }

  function handleExport() {
    const data = {
      exportDate: new Date().toISOString(),
      user:       { name: user?.name, email: user?.email },
      readings,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url;
    a.download = `bpvision-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('✅ Data exported successfully!');
  }

  const initials = user?.name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase()).join('') ?? '';

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">⚙️ Settings</h1>
        <p className="page-subtitle">Manage your account and data.</p>
      </div>

      {notification && (
        <div style={{
          position: 'fixed', top: '1.5rem', right: '1.5rem', zIndex: 999,
          background: 'var(--color-card)', border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)', padding: '0.875rem 1.25rem',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          color: 'var(--color-text)', fontWeight: 600, animation: 'fadeIn 200ms ease',
        }}>
          {notification}
        </div>
      )}

      {/* ── Profile ──────────────────────────────────────────────────────────── */}
      <section className="section">
        <h2 className="section-title">👤 Profile</h2>
        <div className="card" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div className="user-avatar" style={{ width: 64, height: 64, fontSize: '1.25rem' }}>
              {initials}
            </div>
            <div>
              <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800 }}>{user?.name}</div>
              <div style={{ color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>{user?.email}</div>
              <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                <span className="badge" style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)' }}>
                  Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '—'}
                </span>
                {user?.isAdmin && (
                  <span className="badge" style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.3)' }}>
                    👑 Administrator
                  </span>
                )}
              </div>
            </div>
          </div>
          <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-md)', display: 'flex', gap: '2rem' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, color: 'var(--color-primary)' }}>{readings.length}</div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>Total Readings</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, color: '#22C55E' }}>
                {readings.length > 0 ? readings[readings.length - 1]?.date : '—'}
              </div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>Last Reading</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Data & Privacy ──────────────────────────────────────────────────── */}
      <section className="section">
        <h2 className="section-title">🔒 Data & Privacy</h2>
        <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {/* Export */}
          <button
            id="export-data-btn"
            onClick={handleExport}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.875rem',
              padding: '1rem 1.25rem', background: 'var(--color-surface)',
              border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
              cursor: 'pointer', color: 'var(--color-text)', textAlign: 'left', width: '100%',
              transition: 'all 200ms ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-primary)'; e.currentTarget.style.background = 'var(--color-primary-subtle)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.background = 'var(--color-surface)'; }}
          >
            <span style={{ fontSize: '1.5rem' }}>📥</span>
            <div>
              <div style={{ fontWeight: 700 }}>Export All My Data (JSON)</div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>Download {readings.length} readings as a JSON file</div>
            </div>
          </button>

          {/* Delete Readings */}
          <button
            id="delete-readings-btn"
            onClick={() => { setConfirmDelete('readings'); setConfirmText(''); }}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.875rem',
              padding: '1rem 1.25rem', background: 'var(--color-surface)',
              border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
              cursor: readings.length === 0 ? 'not-allowed' : 'pointer',
              color: readings.length === 0 ? 'var(--color-text-muted)' : 'var(--color-text)',
              textAlign: 'left', width: '100%', opacity: readings.length === 0 ? 0.5 : 1,
              transition: 'all 200ms ease',
            }}
            disabled={readings.length === 0}
            onMouseEnter={e => { if (readings.length > 0) { e.currentTarget.style.borderColor = '#F97316'; e.currentTarget.style.background = 'rgba(249,115,22,0.08)'; }}}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.background = 'var(--color-surface)'; }}
          >
            <span style={{ fontSize: '1.5rem' }}>🗑️</span>
            <div>
              <div style={{ fontWeight: 700, color: readings.length > 0 ? '#F97316' : 'inherit' }}>Delete All Readings</div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                {readings.length === 0 ? 'No readings to delete' : `Permanently delete all ${readings.length} readings`}
              </div>
            </div>
          </button>

          {/* Delete Account */}
          <button
            id="delete-account-btn"
            onClick={() => { setConfirmDelete('account'); setConfirmText(''); }}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.875rem',
              padding: '1rem 1.25rem', background: 'rgba(220,38,38,0.06)',
              border: '1px solid rgba(220,38,38,0.2)', borderRadius: 'var(--radius-md)',
              cursor: 'pointer', color: 'var(--color-crisis)', textAlign: 'left', width: '100%',
              transition: 'all 200ms ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(220,38,38,0.12)'; e.currentTarget.style.borderColor = '#DC2626'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(220,38,38,0.06)'; e.currentTarget.style.borderColor = 'rgba(220,38,38,0.2)'; }}
          >
            <span style={{ fontSize: '1.5rem' }}>⚠️</span>
            <div>
              <div style={{ fontWeight: 700 }}>Delete Account</div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'rgba(239,68,68,0.7)' }}>Permanently delete your account and all data</div>
            </div>
          </button>
        </div>
      </section>

      {/* ── Admin Panel ─────────────────────────────────────────────────────── */}
      {user?.isAdmin && (
        <section className="section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 className="section-title" style={{ margin: 0 }}>👑 Admin Panel — All Accounts</h2>
            <button onClick={refreshAdmin} className="btn btn-secondary" style={{ fontSize: 'var(--font-size-sm)', padding: '0.4rem 0.875rem' }}>
              🔄 Refresh
            </button>
          </div>
          {adminRows.length === 0 ? (
            <div className="card" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              No other accounts found.
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Readings</th>
                      <th>Last Reading</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminRows.map(row => {
                      const lastR = row.readings.length > 0 ? row.readings[row.readings.length - 1] : null;
                      const isMe  = row.userId === user.id;
                      return (
                        <tr key={row.userId} style={{ background: isMe ? 'var(--color-primary-subtle)' : undefined }}>
                          <td style={{ fontWeight: 700 }}>
                            {row.userName} {isMe && <span style={{ fontSize: '0.72rem', color: 'var(--color-primary)' }}>(you)</span>}
                          </td>
                          <td style={{ color: 'var(--color-text-muted)' }}>{row.email}</td>
                          <td>
                            {row.isAdmin
                              ? <span className="badge" style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B' }}>👑 Admin</span>
                              : <span className="badge" style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)' }}>Member</span>
                            }
                          </td>
                          <td style={{ color: 'var(--color-primary)', fontWeight: 700 }}>{row.count}</td>
                          <td style={{ color: 'var(--color-text-muted)' }}>
                            {lastR ? `${lastR.systolic}/${lastR.diastolic} on ${lastR.date}` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <div style={{ marginTop: '0.75rem', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-subtle)' }}>
            🔒 As admin, you can view all registered accounts. Each user's readings are private to them.
          </div>
        </section>
      )}

      {/* ── Disclaimer ──────────────────────────────────────────────────────── */}
      <div className="insight-disclaimer" style={{ marginTop: '2rem' }}>
        ⚕️ BPVision AI provides informational insights only. Always consult a qualified healthcare professional for medical advice.
      </div>

      {/* ── Confirmation Modals ──────────────────────────────────────────────── */}
      {confirmDelete && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          backdropFilter: 'blur(4px)',
        }}>
          <div style={{
            background: 'var(--color-card)', border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)', padding: '2rem', maxWidth: 420, width: '100%',
            boxShadow: '0 24px 60px rgba(0,0,0,0.5)', animation: 'fadeIn 200ms ease',
          }}>
            <div style={{ fontSize: '2.5rem', textAlign: 'center', marginBottom: '0.75rem' }}>
              {confirmDelete === 'account' ? '🚨' : '🗑️'}
            </div>
            <h3 style={{ margin: '0 0 0.5rem', textAlign: 'center', fontSize: 'var(--font-size-xl)' }}>
              {confirmDelete === 'account' ? 'Delete Account?' : 'Delete All Readings?'}
            </h3>
            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', marginBottom: '1.5rem', fontSize: 'var(--font-size-sm)' }}>
              {confirmDelete === 'account'
                ? 'This will permanently delete your account and all your readings. This cannot be undone.'
                : `This will permanently delete all ${readings.length} readings. This cannot be undone.`
              }
            </p>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">
                Type <strong style={{ color: '#EF4444' }}>
                  {confirmDelete === 'account' ? 'DELETE ACCOUNT' : 'DELETE'}
                </strong> to confirm
              </label>
              <input
                id="confirm-delete-input"
                className="form-input"
                type="text"
                placeholder={confirmDelete === 'account' ? 'DELETE ACCOUNT' : 'DELETE'}
                value={confirmText}
                onChange={e => setConfirmText(e.target.value)}
                autoFocus
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={() => { setConfirmDelete(null); setConfirmText(''); }}
              >
                Cancel
              </button>
              <button
                id="confirm-delete-btn"
                className="btn"
                style={{
                  flex: 1,
                  background: confirmText === (confirmDelete === 'account' ? 'DELETE ACCOUNT' : 'DELETE')
                    ? '#DC2626' : 'var(--color-surface)',
                  color: confirmText === (confirmDelete === 'account' ? 'DELETE ACCOUNT' : 'DELETE')
                    ? '#fff' : 'var(--color-text-muted)',
                  cursor: confirmText === (confirmDelete === 'account' ? 'DELETE ACCOUNT' : 'DELETE')
                    ? 'pointer' : 'not-allowed',
                  transition: 'all 200ms ease',
                }}
                onClick={confirmDelete === 'account' ? handleDeleteAccount : handleDeleteReadings}
              >
                {confirmDelete === 'account' ? 'Delete Account' : 'Delete Readings'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
