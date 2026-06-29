'use client';
import { useState } from 'react';
import { medications } from '@/lib/demoData';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function MedicationsPage() {
  const [activeTab, setActiveTab] = useState<'list' | 'adherence' | 'add'>('list');
  const [showForm, setShowForm] = useState(false);

  // Mock adherence grid (last 4 weeks)
  const adherenceGrid = DAYS.map(day => ({
    day,
    weeks: [true, true, day !== 'Sat', true].map((taken, wi) => ({
      taken,
      week: `Week ${wi + 1}`,
    })),
  }));

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">💊 Medications</h1>
          <p className="page-subtitle">Track your blood pressure medications and adherence</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add Medication</button>
      </div>

      {/* Tabs */}
      <div className="tab-bar" style={{ marginBottom: '2rem' }}>
        <button className={`tab-btn ${activeTab === 'list' ? 'tab-btn-active' : ''}`} onClick={() => setActiveTab('list')}>My Medications</button>
        <button className={`tab-btn ${activeTab === 'adherence' ? 'tab-btn-active' : ''}`} onClick={() => setActiveTab('adherence')}>Adherence Report</button>
      </div>

      {activeTab === 'list' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {medications.map(med => (
            <div key={med.id} className="card medication-detail-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'var(--color-primary-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
                    💊
                  </div>
                  <div>
                    <h3 style={{ marginBottom: '0.2rem' }}>{med.name}</h3>
                    <p className="text-muted">{med.dose} · {med.schedule} daily</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: med.adherence >= 90 ? 'var(--color-normal)' : 'var(--color-warning)' }}>
                      {med.adherence}%
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.85rem' }}>adherence</div>
                  </div>
                  <div>
                    <div className={`badge ${med.adherence >= 90 ? 'badge-normal' : 'badge-elevated'}`} style={{ marginBottom: '0.4rem' }}>
                      {med.adherence >= 90 ? '✓ Great' : '⚠ Improve'}
                    </div>
                    <p className="text-muted" style={{ fontSize: '0.85rem' }}>Next: {med.nextDose}</p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <button className="btn btn-ghost btn-sm">✏️ Edit</button>
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)' }}>🗑 Delete</button>
                  </div>
                </div>
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
                <button className="btn btn-primary btn-sm">✓ Mark Taken</button>
                <button className="btn btn-ghost btn-sm">✗ Skip Today</button>
              </div>
            </div>
          ))}

          <div className="card" style={{ background: 'var(--color-surface)', textAlign: 'center', padding: '2rem', border: '2px dashed var(--color-border)' }}>
            <p className="text-muted" style={{ marginBottom: '1rem' }}>Add more medications to track your full regimen</p>
            <button className="btn btn-outline" onClick={() => setShowForm(true)}>+ Add Medication</button>
          </div>
        </div>
      )}

      {activeTab === 'adherence' && (
        <div>
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '2rem' }}>
            {[
              { label: 'Overall Adherence', value: '94%', color: 'var(--color-normal)', icon: '📊' },
              { label: 'Doses Taken (30d)', value: '54', color: 'var(--color-primary)', icon: '✓' },
              { label: 'Doses Missed (30d)', value: '3', color: 'var(--color-warning)', icon: '✗' },
            ].map(s => (
              <div key={s.label} className="stat-card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{s.icon}</div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: s.color }}>{s.value}</div>
                <div className="text-muted" style={{ fontSize: '0.9rem' }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '1.5rem' }}>Weekly Adherence Calendar (Last 4 Weeks)</h3>
            <div style={{ overflowX: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'auto repeat(4, 1fr)', gap: '0.5rem', minWidth: '400px' }}>
                <div />
                {['Week 1', 'Week 2', 'Week 3', 'Week 4'].map(w => (
                  <div key={w} style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem', paddingBottom: '0.5rem' }}>{w}</div>
                ))}
                {adherenceGrid.map(({ day, weeks }) => (
                  <>
                    <div key={`${day}-label`} style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center' }}>{day}</div>
                    {weeks.map(({ taken, week }) => (
                      <div
                        key={`${day}-${week}`}
                        style={{
                          height: '40px',
                          borderRadius: '6px',
                          background: taken ? 'var(--color-normal-bg)' : 'var(--color-danger-bg)',
                          border: `1px solid ${taken ? 'var(--color-normal)' : 'var(--color-danger)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.9rem',
                          color: taken ? 'var(--color-normal)' : 'var(--color-danger)',
                        }}
                      >
                        {taken ? '✓' : '✗'}
                      </div>
                    ))}
                  </>
                ))}
              </div>
            </div>
            <p className="text-muted" style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
              ✓ = Taken &nbsp;&nbsp; ✗ = Missed
            </p>
          </div>
        </div>
      )}

      {/* Add Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-panel animate-scale-in" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h2>Add Medication</h2>
              <button className="modal-close" onClick={() => setShowForm(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Medication Name</label>
              <input type="text" className="form-input" placeholder="e.g. Lisinopril" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Dosage</label>
                <input type="text" className="form-input" placeholder="e.g. 10mg" />
              </div>
              <div className="form-group">
                <label className="form-label">Schedule Time</label>
                <input type="time" className="form-input" defaultValue="08:00" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Frequency</label>
              <select className="form-input">
                <option>Once Daily</option>
                <option>Twice Daily</option>
                <option>Three Times Daily</option>
                <option>As Needed</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Prescribed By (optional)</label>
              <input type="text" className="form-input" placeholder="Dr. Name" />
            </div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Save Medication</button>
              <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
