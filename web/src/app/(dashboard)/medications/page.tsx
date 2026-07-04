'use client';
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import type { Medication } from '@/lib/store';

export default function MedicationsPage() {
  const { medications, setMedications } = useApp();
  const [activeTab,  setActiveTab]  = useState<'list' | 'add'>('list');
  const [name,       setName]       = useState('');
  const [dose,       setDose]       = useState('');
  const [schedule,   setSchedule]   = useState('08:00');
  const [formError,  setFormError]  = useState('');

  function saveMed() {
    if (!name.trim()) { setFormError('Please enter the medication name.'); return; }
    if (!dose.trim()) { setFormError('Please enter the dosage.'); return; }
    const newMed: Medication = {
      id: Date.now().toString(36),
      name: name.trim(),
      dose: dose.trim(),
      schedule,
      active: true,
    };
    setMedications([...medications, newMed]);
    setName(''); setDose(''); setSchedule('08:00'); setFormError('');
    setActiveTab('list');
  }

  function toggleActive(id: string) {
    setMedications(medications.map(m => m.id === id ? { ...m, active: !m.active } : m));
  }

  function deleteMed(id: string) {
    setMedications(medications.filter(m => m.id !== id));
  }

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">💊 Medications</h1>
          <p className="page-subtitle">Track your blood pressure medications</p>
        </div>
        <button className="btn btn-primary" onClick={() => setActiveTab('add')}>+ Add Medication</button>
      </div>

      {/* Tabs */}
      <div className="tab-bar" style={{ marginBottom: '2rem', maxWidth: 340 }}>
        <button className={`tab-btn ${activeTab === 'list' ? 'tab-btn-active' : ''}`} onClick={() => setActiveTab('list')}>My Medications</button>
        <button className={`tab-btn ${activeTab === 'add'  ? 'tab-btn-active' : ''}`} onClick={() => setActiveTab('add')}>+ Add New</button>
      </div>

      {/* ── List ──────────────────────────────────────────────────────────── */}
      {activeTab === 'list' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {medications.length === 0 ? (
            <div className="empty-state" style={{ padding: '3rem 2rem' }}>
              <div className="empty-state-icon">💊</div>
              <h2>No medications yet</h2>
              <p>Add your blood pressure medications to track them here.</p>
              <button className="btn btn-primary" onClick={() => setActiveTab('add')} style={{ marginTop: '0.5rem' }}>
                + Add First Medication
              </button>
            </div>
          ) : medications.map(med => (
            <div key={med.id} className="card" style={{ padding: '1.5rem', opacity: med.active ? 1 : 0.6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
                <div style={{
                  width: 52, height: 52, borderRadius: '50%',
                  background: med.active ? 'var(--color-primary-subtle)' : 'var(--color-surface)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', flexShrink: 0,
                }}>
                  💊
                </div>
                <div style={{ flex: 1, minWidth: 140 }}>
                  <h3 style={{ margin: '0 0 0.2rem', fontSize: 'var(--font-size-lg)' }}>{med.name}</h3>
                  <p style={{ color: 'var(--color-text-muted)', margin: 0, fontSize: 'var(--font-size-sm)' }}>
                    {med.dose} · ⏰ {med.schedule}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="badge" style={{
                    background: med.active ? 'rgba(34,197,94,0.15)' : 'var(--color-surface)',
                    color: med.active ? 'var(--color-normal)' : 'var(--color-text-muted)',
                    border: `1px solid ${med.active ? 'rgba(34,197,94,0.3)' : 'var(--color-border)'}`,
                  }}>
                    {med.active ? '✓ Active' : '⏸ Paused'}
                  </span>
                  <button
                    onClick={() => toggleActive(med.id)}
                    className="btn btn-secondary"
                    style={{ fontSize: 'var(--font-size-sm)', padding: '0.35rem 0.75rem' }}
                  >
                    {med.active ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    onClick={() => deleteMed(med.id)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: 'var(--color-text-subtle)', fontSize: '1.1rem', padding: '0.25rem 0.4rem',
                      borderRadius: 'var(--radius-sm)', transition: 'color 150ms ease',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.color = '#EF4444')}
                    onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-text-subtle)')}
                    title="Delete medication"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Add Form ───────────────────────────────────────────────────────── */}
      {activeTab === 'add' && (
        <div className="card" style={{ padding: '2rem', maxWidth: 480 }}>
          <h2 style={{ marginTop: 0, fontSize: 'var(--font-size-xl)' }}>💊 New Medication</h2>

          <div className="form-group">
            <label className="form-label" htmlFor="med-name">Medication Name</label>
            <input id="med-name" className="form-input" type="text" placeholder="e.g. Lisinopril" value={name} onChange={e => setName(e.target.value)} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="med-dose">Dosage</label>
              <input id="med-dose" className="form-input" type="text" placeholder="e.g. 10mg" value={dose} onChange={e => setDose(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="med-schedule">Schedule Time</label>
              <input id="med-schedule" className="form-input" type="time" value={schedule} onChange={e => setSchedule(e.target.value)} />
            </div>
          </div>

          {formError && (
            <div style={{
              background: 'var(--color-crisis-bg)', border: '1px solid rgba(220,38,38,0.3)',
              borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem',
              color: 'var(--color-crisis)', fontSize: 'var(--font-size-sm)', marginBottom: '1rem',
            }}>
              ⚠️ {formError}
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button id="save-med-btn" className="btn btn-primary" style={{ flex: 1 }} onClick={saveMed}>💾 Save Medication</button>
            <button className="btn btn-secondary" onClick={() => { setActiveTab('list'); setFormError(''); }}>Cancel</button>
          </div>

          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', marginTop: '1rem' }}>
            ⚕️ Always take medications exactly as prescribed by your doctor.
          </p>
        </div>
      )}
    </div>
  );
}
