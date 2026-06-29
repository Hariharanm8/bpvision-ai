'use client';
import { useState } from 'react';

export default function SettingsPage() {
  const [name, setName] = useState('John Smith');
  const [email, setEmail] = useState('john.smith@example.com');
  const [dob, setDob] = useState('1960-03-15');
  const [phone, setPhone] = useState('+1 555-0123');
  const [fontSize, setFontSize] = useState('large');
  const [highContrast, setHighContrast] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [units, setUnits] = useState('mmHg');
  const [notifications, setNotifications] = useState(true);
  const [morningReminder, setMorningReminder] = useState('08:00');
  const [eveningReminder, setEveningReminder] = useState('20:00');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="page-content animate-fade-in-up" style={{ maxWidth: '720px' }}>
      <div className="page-header">
        <h1 className="page-title">⚙️ Settings</h1>
        <p className="page-subtitle">Manage your profile, preferences, and accessibility options</p>
      </div>

      {saved && (
        <div className="alert alert-success animate-scale-in" style={{ marginBottom: '1.5rem' }}>
          ✅ Settings saved successfully!
        </div>
      )}

      {/* Profile */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>👤 Profile Information</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input type="text" className="form-input" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Date of Birth</label>
            <input type="date" className="form-input" value={dob} onChange={e => setDob(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input type="tel" className="form-input" value={phone} onChange={e => setPhone(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Accessibility */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>♿ Accessibility</h2>

        <div className="form-group">
          <label className="form-label">Font Size</label>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {[
              { id: 'normal', label: 'A Normal', size: '1rem' },
              { id: 'large', label: 'A Large', size: '1.125rem' },
              { id: 'extra-large', label: 'A Extra Large', size: '1.25rem' },
            ].map(f => (
              <button key={f.id} type="button" onClick={() => setFontSize(f.id)}
                className={`btn ${fontSize === f.id ? 'btn-primary' : 'btn-outline'}`}
                style={{ flex: 1, height: '52px', fontSize: f.size }}>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[
            { label: '🌙 Dark Mode', value: darkMode, setter: setDarkMode, desc: 'Dark background, easier on eyes' },
            { label: '⚡ High Contrast Mode', value: highContrast, setter: setHighContrast, desc: 'Stronger color contrast for better visibility' },
          ].map(s => (
            <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-md)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 'var(--font-size-base)' }}>{s.label}</div>
                <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>{s.desc}</div>
              </div>
              <button
                type="button"
                onClick={() => s.setter(!s.value)}
                style={{
                  width: '56px', height: '28px', borderRadius: '14px',
                  background: s.value ? 'var(--color-primary)' : 'var(--color-border)',
                  border: 'none', cursor: 'pointer', transition: 'background 0.2s ease',
                  position: 'relative',
                }}
              >
                <span style={{
                  position: 'absolute', top: '3px',
                  left: s.value ? '30px' : '3px',
                  width: '22px', height: '22px', borderRadius: '50%',
                  background: 'white', transition: 'left 0.2s ease',
                }} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Units */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>📏 Units & Measurements</h2>
        <div className="form-group">
          <label className="form-label">Blood Pressure Units</label>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="button" onClick={() => setUnits('mmHg')} className={`btn ${units === 'mmHg' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1, height: '48px' }}>mmHg (Standard)</button>
            <button type="button" onClick={() => setUnits('kPa')} className={`btn ${units === 'kPa' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1, height: '48px' }}>kPa (Metric)</button>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>🔔 Reminders & Notifications</h2>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', padding: '1rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-md)' }}>
          <div>
            <div style={{ fontWeight: 600 }}>Enable Notifications</div>
            <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>Medication reminders and health alerts</div>
          </div>
          <button type="button" onClick={() => setNotifications(!notifications)}
            style={{ width: '56px', height: '28px', borderRadius: '14px', background: notifications ? 'var(--color-primary)' : 'var(--color-border)', border: 'none', cursor: 'pointer', transition: 'background 0.2s ease', position: 'relative' }}>
            <span style={{ position: 'absolute', top: '3px', left: notifications ? '30px' : '3px', width: '22px', height: '22px', borderRadius: '50%', background: 'white', transition: 'left 0.2s ease' }} />
          </button>
        </div>
        {notifications && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">⏰ Morning Reading Reminder</label>
              <input type="time" className="form-input" value={morningReminder} onChange={e => setMorningReminder(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">🌙 Evening Reading Reminder</label>
              <input type="time" className="form-input" value={eveningReminder} onChange={e => setEveningReminder(e.target.value)} />
            </div>
          </div>
        )}
      </div>

      {/* Data */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>🔒 Data & Privacy</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <button className="btn btn-outline" style={{ height: '48px', justifyContent: 'flex-start', paddingLeft: '1.25rem' }}>⬇️ Export All My Data (JSON)</button>
          <button className="btn btn-outline" style={{ height: '48px', justifyContent: 'flex-start', paddingLeft: '1.25rem' }}>🗑️ Delete All Readings</button>
          <button className="btn btn-outline" style={{ height: '48px', justifyContent: 'flex-start', paddingLeft: '1.25rem', color: 'var(--color-danger)' }}>⚠️ Delete Account</button>
        </div>
      </div>

      <button className="btn btn-primary" onClick={handleSave} style={{ width: '100%', height: '60px', fontSize: 'var(--font-size-lg)' }}>
        💾 Save All Settings
      </button>
    </div>
  );
}
