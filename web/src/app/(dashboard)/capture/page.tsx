'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { classifyBP } from '@/lib/bpUtils';

type Tab = 'upload' | 'manual';
type OcrStep = 'idle' | 'uploading' | 'detecting' | 'extracting' | 'done' | 'error';

const OCR_STEPS = ['uploading', 'detecting', 'extracting', 'done'];
const OCR_STEP_LABELS = ['Uploading image...', 'Detecting BP monitor display...', 'Extracting readings via OCR...', 'Complete!'];

const MOCK_RESULTS = [
  { systolic: 128, diastolic: 82, pulse: 71, confidence: 96 },
  { systolic: 135, diastolic: 87, pulse: 74, confidence: 91 },
  { systolic: 118, diastolic: 75, pulse: 68, confidence: 94 },
];

export default function CapturePage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('upload');
  const [ocrStep, setOcrStep] = useState<OcrStep>('idle');
  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<{ systolic: number; diastolic: number; pulse: number; confidence: number } | null>(null);
  const [editSys, setEditSys] = useState('');
  const [editDia, setEditDia] = useState('');
  const [editPulse, setEditPulse] = useState('');
  const [manSys, setManSys] = useState('');
  const [manDia, setManDia] = useState('');
  const [manPulse, setManPulse] = useState('');
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);
  const [manError, setManError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const runOcr = async (file: File) => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setOcrStep('uploading');
    await new Promise(r => setTimeout(r, 700));
    setOcrStep('detecting');
    await new Promise(r => setTimeout(r, 900));
    setOcrStep('extracting');
    await new Promise(r => setTimeout(r, 1100));
    const mockResult = MOCK_RESULTS[Math.floor(Math.random() * MOCK_RESULTS.length)];
    setResult(mockResult);
    setEditSys(String(mockResult.systolic));
    setEditDia(String(mockResult.diastolic));
    setEditPulse(String(mockResult.pulse));
    setOcrStep('done');
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    runOcr(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleSaveOcr = () => {
    setSaved(true);
    setTimeout(() => router.push('/'), 1200);
  };

  const validateManual = () => {
    const s = parseInt(manSys), d = parseInt(manDia), p = parseInt(manPulse);
    if (!s || !d || !p) return 'Please fill all three fields.';
    if (s < 60 || s > 300) return 'Systolic must be between 60 and 300 mmHg.';
    if (d < 40 || d > 200) return 'Diastolic must be between 40 and 200 mmHg.';
    if (s <= d) return 'Systolic must be greater than Diastolic.';
    if (p < 30 || p > 250) return 'Pulse must be between 30 and 250 bpm.';
    return '';
  };

  const handleManualSave = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateManual();
    if (err) { setManError(err); return; }
    setSaved(true);
    setTimeout(() => router.push('/'), 1200);
  };

  const currentStep = OCR_STEPS.indexOf(ocrStep);

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">📷 Add Reading</h1>
        <p className="page-subtitle">Scan your BP monitor or enter values manually</p>
      </div>

      {/* Tabs */}
      <div className="tab-bar" style={{ marginBottom: '2rem' }}>
        <button className={`tab-btn ${tab === 'upload' ? 'tab-btn-active' : ''}`} onClick={() => { setTab('upload'); setOcrStep('idle'); setPreviewUrl(null); setResult(null); setSaved(false); }}>
          📷 Scan / Upload Image
        </button>
        <button className={`tab-btn ${tab === 'manual' ? 'tab-btn-active' : ''}`} onClick={() => { setTab('manual'); setSaved(false); }}>
          ✏️ Manual Entry
        </button>
      </div>

      {/* ── Upload Tab ──────────────────────────────────────────── */}
      {tab === 'upload' && (
        <div>
          {ocrStep === 'idle' && (
            <div
              className={`upload-zone ${dragOver ? 'upload-zone-drag' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={e => e.key === 'Enter' && fileRef.current?.click()}
              aria-label="Upload blood pressure monitor image"
            >
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
              <div className="upload-zone-icon animate-float">📸</div>
              <h3>Drop your BP monitor photo here</h3>
              <p className="text-muted">or click to browse from your device</p>
              <p className="text-subtle" style={{ fontSize: '0.9rem', marginTop: '0.75rem' }}>
                Supports JPG, PNG, HEIC · Works with glare, angle, low light
              </p>
              <button className="btn btn-primary" style={{ marginTop: '1.5rem', pointerEvents: 'none' }}>
                Choose Photo
              </button>
            </div>
          )}

          {/* OCR Progress */}
          {ocrStep !== 'idle' && ocrStep !== 'done' && ocrStep !== 'error' && (
            <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
              {previewUrl && (
                <img src={previewUrl} alt="Uploaded" style={{ maxHeight: '200px', borderRadius: '12px', marginBottom: '2rem', objectFit: 'contain', border: '1px solid var(--color-border)' }} />
              )}
              <div className="ocr-steps">
                {OCR_STEPS.slice(0, 3).map((step, i) => (
                  <div key={step} className={`ocr-step ${currentStep >= i ? 'ocr-step-done' : ''} ${currentStep === i ? 'ocr-step-active' : ''}`}>
                    <div className="ocr-step-dot">
                      {currentStep > i ? '✓' : currentStep === i ? <span className="animate-spin" style={{ display: 'inline-block' }}>⏳</span> : String(i + 1)}
                    </div>
                    <span>{OCR_STEP_LABELS[i]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* OCR Result */}
          {ocrStep === 'done' && result && (
            <div className="animate-scale-in">
              <div style={{ display: 'grid', gridTemplateColumns: previewUrl ? '1fr 1fr' : '1fr', gap: '1.5rem' }}>
                {previewUrl && (
                  <div>
                    <h3 style={{ marginBottom: '1rem' }}>Uploaded Image</h3>
                    <img src={previewUrl} alt="BP Monitor" style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--color-border)' }} />
                  </div>
                )}
                <div>
                  <div className="card" style={{ marginBottom: '1.5rem' }}>
                    <div className="flex items-center justify-between" style={{ marginBottom: '1rem' }}>
                      <h3>Extracted Reading</h3>
                      <div className="badge badge-normal">✓ OCR Confidence: {result.confidence}%</div>
                    </div>
                    <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.5rem' }}>
                      {[
                        { label: 'SYSTOLIC', value: result.systolic, color: '#EF4444' },
                        { label: 'DIASTOLIC', value: result.diastolic, color: '#3B82F6' },
                        { label: 'PULSE', value: result.pulse, color: '#06B6D4' },
                      ].map(f => (
                        <div key={f.label} style={{ textAlign: 'center', flex: 1 }}>
                          <div style={{ fontSize: '3rem', fontWeight: 800, color: f.color }}>{f.value}</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{f.label}</div>
                        </div>
                      ))}
                    </div>
                    {(() => {
                      const c = classifyBP(result.systolic, result.diastolic);
                      return (
                        <div style={{ background: c.bgColor, borderRadius: '8px', padding: '0.75rem 1rem', border: `1px solid ${c.borderColor}` }}>
                          <strong style={{ color: c.color }}>{c.label}</strong>
                          <p className="text-muted" style={{ marginTop: '0.25rem', fontSize: '0.9rem' }}>{c.description}</p>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="card">
                    <h3 style={{ marginBottom: '1rem' }}>✏️ Edit & Confirm</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                      {[
                        { label: 'Systolic', val: editSys, set: setEditSys, min: 60, max: 300 },
                        { label: 'Diastolic', val: editDia, set: setEditDia, min: 40, max: 200 },
                        { label: 'Pulse', val: editPulse, set: setEditPulse, min: 30, max: 250 },
                      ].map(f => (
                        <div key={f.label} className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">{f.label}</label>
                          <input type="number" className="form-input" value={f.val} onChange={e => f.set(e.target.value)} min={f.min} max={f.max} style={{ textAlign: 'center', fontSize: 'var(--font-size-xl)', fontWeight: 700 }} />
                        </div>
                      ))}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Notes (optional)</label>
                      <textarea className="form-input" rows={2} placeholder="e.g. After walking, before medication..." value={notes} onChange={e => setNotes(e.target.value)} />
                    </div>
                    {saved ? (
                      <div className="alert alert-success animate-scale-in">✅ Reading saved! Redirecting to dashboard...</div>
                    ) : (
                      <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSaveOcr}>💾 Save Reading</button>
                        <button className="btn btn-ghost" onClick={() => { setOcrStep('idle'); setPreviewUrl(null); setResult(null); }}>← Rescan</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tips */}
          {ocrStep === 'idle' && (
            <div className="card" style={{ marginTop: '2rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>💡 Tips for Best Results</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                {[
                  { icon: '💡', tip: 'Take the photo in good lighting' },
                  { icon: '📐', tip: 'Hold the camera directly in front of the monitor' },
                  { icon: '🔍', tip: 'Make sure all 3 numbers are visible' },
                  { icon: '🚫', tip: 'Avoid flash glare on the screen' },
                ].map(t => (
                  <div key={t.icon} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', padding: '0.75rem', background: 'var(--color-surface)', borderRadius: '8px' }}>
                    <span style={{ fontSize: '1.5rem' }}>{t.icon}</span>
                    <p className="text-muted" style={{ fontSize: '0.95rem' }}>{t.tip}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Manual Entry Tab ────────────────────────────────────── */}
      {tab === 'manual' && (
        <div className="card" style={{ maxWidth: '560px' }}>
          <h2 style={{ marginBottom: '0.5rem' }}>Enter Your Reading</h2>
          <p className="text-muted" style={{ marginBottom: '2rem' }}>Type in the values shown on your blood pressure monitor</p>

          <form onSubmit={handleManualSave}>
            {/* Large number inputs */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
              {[
                { id: 'man-sys', label: '🔴 Systolic (SYS)', help: 'Top/first number', val: manSys, set: setManSys, min: 60, max: 300 },
                { id: 'man-dia', label: '🔵 Diastolic (DIA)', help: 'Bottom/second number', val: manDia, set: setManDia, min: 40, max: 200 },
                { id: 'man-pulse', label: '♥ Pulse Rate', help: 'Heartbeats per minute', val: manPulse, set: setManPulse, min: 30, max: 250 },
              ].map(f => (
                <div key={f.id} className="form-group" style={{ marginBottom: 0, textAlign: 'center' }}>
                  <label className="form-label" htmlFor={f.id}>{f.label}</label>
                  <input
                    id={f.id}
                    type="number"
                    className="form-input"
                    placeholder="—"
                    value={f.val}
                    onChange={e => { f.set(e.target.value); setManError(''); }}
                    min={f.min}
                    max={f.max}
                    style={{ textAlign: 'center', fontSize: '2.5rem', fontWeight: 800, height: '80px', letterSpacing: '0.05em' }}
                    required
                  />
                  <p className="text-subtle" style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>{f.help}</p>
                </div>
              ))}
            </div>

            {/* Live preview */}
            {manSys && manDia && (() => {
              const s = parseInt(manSys), d = parseInt(manDia);
              if (s > 0 && d > 0 && s > d) {
                const c = classifyBP(s, d);
                return (
                  <div style={{ background: c.bgColor, border: `1px solid ${c.borderColor}`, borderRadius: '10px', padding: '1rem', marginBottom: '1.5rem', textAlign: 'center' }}>
                    <strong style={{ color: c.color, fontSize: 'var(--font-size-lg)' }}>{c.label}</strong>
                    <p className="text-muted" style={{ marginTop: '0.25rem', fontSize: '0.9rem' }}>{c.description}</p>
                  </div>
                );
              }
              return null;
            })()}

            {manError && (
              <div className="alert alert-danger" style={{ marginBottom: '1.5rem' }}>⚠️ {manError}</div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="notes">📝 Notes (optional)</label>
              <textarea id="notes" className="form-input" rows={3} placeholder="e.g. Morning reading, after exercise, feeling stressed..." value={notes} onChange={e => setNotes(e.target.value)} />
            </div>

            <div className="form-group">
              <label className="form-label">📍 Context</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {['Morning', 'Afternoon', 'Evening', 'After Meal', 'Before Meal', 'After Exercise', 'Rest', 'Stressed'].map(tag => (
                  <button key={tag} type="button" className="badge badge-normal" style={{ cursor: 'pointer', fontSize: '0.9rem', padding: '0.4rem 0.8rem' }}>
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {saved ? (
              <div className="alert alert-success animate-scale-in">✅ Reading saved! Redirecting...</div>
            ) : (
              <button type="submit" className="btn btn-primary" style={{ width: '100%', height: '60px', fontSize: 'var(--font-size-lg)' }}>
                💾 Save Reading
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
