'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { classifyBP, getBPCategoryColor } from '@/lib/bpUtils';

type Mode = 'manual' | 'info';

export default function CapturePage() {
  const { addReading } = useApp();
  const router = useRouter();

  const [mode,      setMode]      = useState<Mode>('manual');
  const [systolic,  setSystolic]  = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [pulse,     setPulse]     = useState('');
  const [date,      setDate]      = useState(() => new Date().toISOString().slice(0, 10));
  const [time,      setTime]      = useState(() => new Date().toTimeString().slice(0, 5));
  const [notes,     setNotes]     = useState('');
  const [saved,     setSaved]     = useState(false);
  const [error,     setError]     = useState('');

  const sys = parseInt(systolic,  10);
  const dia = parseInt(diastolic, 10);
  const pul = parseInt(pulse,     10);

  const isValid = sys >= 60 && sys <= 250 && dia >= 40 && dia <= 150 && pul >= 30 && pul <= 200;
  const preview = (sys && dia) ? classifyBP(sys, dia) : null;

  function handleSave() {
    setError('');
    if (!systolic || !diastolic || !pulse) { setError('Please fill in all three values.'); return; }
    if (!isValid) { setError('Values are out of normal range. Please double-check.'); return; }

    addReading({ systolic: sys, diastolic: dia, pulse: pul, date, time, source: 'manual', notes });
    setSaved(true);
    setTimeout(() => {
      router.push('/');
    }, 1600);
  }

  if (saved) {
    return (
      <div className="page-content">
        <div className="empty-state">
          <div className="empty-state-icon">✅</div>
          <h2>Reading Saved!</h2>
          <p>Your reading of <strong>{systolic}/{diastolic} mmHg</strong> has been saved securely.<br/>Returning to dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">➕ Add Reading</h1>
        <p className="page-subtitle">Enter your blood pressure values manually.</p>
      </div>

      {/* Mode tabs */}
      <div className="tab-bar" style={{ maxWidth: 380, marginBottom: '2rem' }}>
        {(['manual', 'info'] as Mode[]).map(m => (
          <button key={m} className={`tab-btn ${mode === m ? 'tab-btn-active' : ''}`}
            onClick={() => setMode(m)}>
            {m === 'manual' ? '⌨️ Manual Entry' : 'ℹ️ How to Measure'}
          </button>
        ))}
      </div>

      {mode === 'info' ? (
        <div className="section">
          <div className="card" style={{ padding: '2rem', maxWidth: 600 }}>
            <h2 style={{ marginTop: 0, fontSize: 'var(--font-size-xl)' }}>📏 How to Take a Correct Reading</h2>
            {[
              ['1. Rest first',         'Sit quietly for 5 minutes before measuring.'],
              ['2. Sit correctly',       'Back straight, feet flat, arm at heart level.'],
              ['3. Empty bladder',       'Full bladder can raise readings by 10–15 mmHg.'],
              ['4. No caffeine/exercise','Avoid for 30 minutes before measuring.'],
              ['5. Two measurements',   'Take two readings, 1–2 minutes apart. Record both.'],
              ['6. Same time daily',    'Morning before medication is ideal for consistency.'],
            ].map(([title, desc]) => (
              <div key={title} style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'flex-start' }}>
                <div style={{ fontWeight: 700, color: 'var(--color-primary)', minWidth: 160 }}>{title}</div>
                <div style={{ color: 'var(--color-text-muted)' }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px,520px) 1fr', gap: '2rem', alignItems: 'start' }}>
          {/* Form */}
          <div className="card" style={{ padding: '2rem' }}>
            <h2 style={{ marginTop: 0, fontSize: 'var(--font-size-lg)' }}>Enter Reading</h2>

            {/* BP values */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
              {[
                { id: 'inp-sys', label: 'Systolic (top)', val: systolic,  set: setSystolic,  placeholder: '120', color: '#EF4444', hint: '60–250' },
                { id: 'inp-dia', label: 'Diastolic (bot)', val: diastolic, set: setDiastolic, placeholder: '80',  color: '#3B82F6', hint: '40–150' },
                { id: 'inp-pul', label: 'Pulse (BPM)',     val: pulse,     set: setPulse,     placeholder: '70',  color: '#06B6D4', hint: '30–200' },
              ].map(f => (
                <div key={f.id} className="form-group">
                  <label className="form-label" htmlFor={f.id}>{f.label}</label>
                  <input
                    id={f.id}
                    className="form-input"
                    type="number"
                    inputMode="numeric"
                    placeholder={f.placeholder}
                    value={f.val}
                    onChange={e => f.set(e.target.value)}
                    style={{ textAlign: 'center', fontSize: 'var(--font-size-lg)', fontWeight: 700, color: f.color }}
                  />
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-subtle)', marginTop: '0.2rem', textAlign: 'center' }}>{f.hint}</div>
                </div>
              ))}
            </div>

            {/* Date + Time */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="inp-date">Date</label>
                <input id="inp-date" className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="inp-time">Time</label>
                <input id="inp-time" className="form-input" type="time" value={time} onChange={e => setTime(e.target.value)} />
              </div>
            </div>

            {/* Notes */}
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label" htmlFor="inp-notes">Notes (optional)</label>
              <textarea
                id="inp-notes"
                className="form-input"
                placeholder="e.g. After exercise, morning reading, felt dizzy…"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={3}
                style={{ resize: 'vertical' }}
              />
            </div>

            {error && (
              <div style={{
                background: 'var(--color-crisis-bg)', border: '1px solid rgba(220,38,38,0.3)',
                borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem',
                color: 'var(--color-crisis)', fontSize: 'var(--font-size-sm)', marginBottom: '1rem',
              }}>
                ⚠️ {error}
              </div>
            )}

            <button
              id="save-reading-btn"
              className="btn btn-primary"
              style={{ width: '100%', fontSize: 'var(--font-size-base)', padding: '0.875rem' }}
              onClick={handleSave}
            >
              💾 Save Reading
            </button>
          </div>

          {/* Live preview */}
          <div>
            {preview && (
              <div className="card" style={{
                padding: '1.75rem',
                border: `1px solid ${getBPCategoryColor(preview.label)}40`,
                background: `linear-gradient(135deg, var(--color-card), ${getBPCategoryColor(preview.label)}18)`,
              }}>
                <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)', marginBottom: '0.5rem' }}>Live Preview</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '3rem', fontWeight: 900, color: getBPCategoryColor(preview.label), lineHeight: 1 }}>{sys}</span>
                  <span style={{ color: 'var(--color-text-subtle)', fontSize: '1.5rem' }}>/</span>
                  <span style={{ fontSize: '2.25rem', fontWeight: 800, color: getBPCategoryColor(preview.label), lineHeight: 1 }}>{dia}</span>
                  <span style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>mmHg</span>
                </div>
                <div className="badge" style={{
                  display: 'inline-block',
                  background: `${getBPCategoryColor(preview.label)}20`,
                  color: getBPCategoryColor(preview.label),
                  border: `1px solid ${getBPCategoryColor(preview.label)}40`,
                  fontSize: 'var(--font-size-base)',
                  padding: '0.4rem 0.9rem',
                  marginBottom: '1rem',
                }}>
                  {preview.label}
                </div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)', margin: 0 }}>
                  {preview.advice}
                </p>
              </div>
            )}

            {/* Quick BP guide */}
            <div className="card" style={{ padding: '1.25rem', marginTop: '1rem' }}>
              <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>
                BP Reference Guide
              </div>
              {[
                { label: 'Normal',             sys: '<120',  dia: '<80',    color: '#22C55E' },
                { label: 'Elevated',           sys: '120–129', dia: '<80',  color: '#EAB308' },
                { label: 'High (Stage 1)',      sys: '130–139', dia: '80–89',color: '#F97316' },
                { label: 'High (Stage 2)',      sys: '≥140',  dia: '≥90',   color: '#EF4444' },
                { label: 'Hypertensive Crisis', sys: '>180', dia: '>120',   color: '#DC2626' },
              ].map(b => (
                <div key={b.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', fontSize: '0.82rem' }}>
                  <span style={{ color: b.color, fontWeight: 600 }}>● {b.label}</span>
                  <span style={{ color: 'var(--color-text-muted)' }}>{b.sys} / {b.dia}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
