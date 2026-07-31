'use client';
import { useState, useRef, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { classifyBP, getBPCategoryColor } from '@/lib/bpUtils';

type InputMode = 'manual' | 'photo' | 'camera' | 'info';

// ── Simple OCR: parse numbers from image text ────────────────────────────────
function parseBPFromText(text: string): { sys: string; dia: string; pulse: string } {
  // Look for patterns like "120/80" or standalone numbers near BP ranges
  const slashMatch = text.match(/(\d{2,3})\s*[\/\|]\s*(\d{2,3})/);
  const numbers = [...text.matchAll(/\d{2,3}/g)].map(m => parseInt(m[0], 10));
  const bpNums  = numbers.filter(n => n >= 40 && n <= 260);
  const pulseNums = numbers.filter(n => n >= 30 && n <= 200);

  let sys = '', dia = '', pulse = '';

  if (slashMatch) {
    sys = slashMatch[1];
    dia = slashMatch[2];
  } else if (bpNums.length >= 2) {
    // Pick largest as systolic, second as diastolic
    const sorted = [...bpNums].sort((a, b) => b - a);
    sys = String(sorted[0]);
    dia = String(sorted[1]);
  }

  // Pulse: a number in 40-120 range that's different from sys/dia
  const pCandidate = pulseNums.find(n => n !== parseInt(sys) && n !== parseInt(dia) && n >= 40 && n <= 130);
  if (pCandidate) pulse = String(pCandidate);

  return { sys, dia, pulse };
}

export default function CapturePage() {
  const { addReading } = useApp();
  const router = useRouter();

  const [inputMode, setInputMode] = useState<InputMode>('manual');
  const [systolic,  setSystolic]  = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [pulse,     setPulse]     = useState('');
  const [date,  setDate]  = useState(() => new Date().toISOString().slice(0, 10));
  const [time,  setTime]  = useState(() => new Date().toTimeString().slice(0, 5));
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  // Photo upload / camera
  const [photoPreview,  setPhotoPreview]  = useState<string | null>(null);
  const [ocrRunning,    setOcrRunning]    = useState(false);
  const [ocrStatus,     setOcrStatus]     = useState('');
  const [ocrDone,       setOcrDone]       = useState(false);
  const [cameraActive,  setCameraActive]  = useState(false);
  const [cameraError,   setCameraError]   = useState('');
  const fileInputRef  = useRef<HTMLInputElement>(null);
  const videoRef      = useRef<HTMLVideoElement>(null);
  const canvasRef     = useRef<HTMLCanvasElement>(null);
  const streamRef     = useRef<MediaStream | null>(null);

  const sys  = parseInt(systolic,  10);
  const dia  = parseInt(diastolic, 10);
  const pul  = parseInt(pulse,     10);
  const isValid = sys >= 60 && sys <= 250 && dia >= 40 && dia <= 150 && pul >= 30 && pul <= 200;
  const preview = (sys && dia) ? classifyBP(sys, dia) : null;

  // Stop camera when switching modes
  useEffect(() => {
    if (inputMode !== 'camera') stopCamera();
  }, [inputMode]);

  useEffect(() => () => stopCamera(), []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }

  async function startCamera() {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError('Camera access denied. Please allow camera permission in your browser settings.');
    }
  }

  function capturePhoto() {
    if (!videoRef.current || !canvasRef.current) return;
    const v = videoRef.current;
    const c = canvasRef.current;
    c.width  = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    const dataUrl = c.toDataURL('image/jpeg', 0.9);
    setPhotoPreview(dataUrl);
    stopCamera();
    runOCR(dataUrl);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target?.result as string;
      setPhotoPreview(dataUrl);
      runOCR(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  async function runOCR(imageDataUrl: string) {
    setOcrRunning(true);
    setOcrDone(false);
    setOcrStatus('Loading OCR engine…');

    try {
      // Dynamically load Tesseract.js only when needed
      const { createWorker } = await import('tesseract.js');
      setOcrStatus('Analysing image…');
      const worker = await createWorker('eng');
      setOcrStatus('Recognising numbers…');

      const { data: { text } } = await worker.recognize(imageDataUrl);
      await worker.terminate();

      const { sys, dia, pulse: p } = parseBPFromText(text);

      if (sys) setSystolic(sys);
      if (dia) setDiastolic(dia);
      if (p)   setPulse(p);

      if (sys || dia) {
        setOcrStatus(`✅ Detected: ${sys || '?'}/${dia || '?'} mmHg${p ? ` · ${p} bpm` : ''}. Please verify the values below.`);
      } else {
        setOcrStatus('⚠️ Could not detect BP numbers. Please enter manually below.');
      }
    } catch {
      setOcrStatus('⚠️ OCR failed. Please type the values manually.');
    } finally {
      setOcrRunning(false);
      setOcrDone(true);
    }
  }

  function retakePhoto() {
    setPhotoPreview(null);
    setOcrDone(false);
    setOcrStatus('');
    setSystolic('');
    setDiastolic('');
    setPulse('');
    if (inputMode === 'camera') startCamera();
  }

  function handleSave() {
    setError('');
    if (!systolic || !diastolic || !pulse) { setError('Please fill in all three values.'); return; }
    if (!isValid)  { setError('Values are out of normal range. Please double-check.'); return; }
    addReading({ systolic: sys, diastolic: dia, pulse: pul, date, time, source: inputMode === 'manual' ? 'manual' : 'photo', notes });
    setSaved(true);
    setTimeout(() => router.push('/'), 1600);
  }

  if (saved) {
    return (
      <div className="page-content">
        <div className="empty-state">
          <div className="empty-state-icon">✅</div>
          <h2>Reading Saved!</h2>
          <p>Your reading of <strong>{systolic}/{diastolic} mmHg</strong> has been saved securely.<br />Returning to dashboard…</p>
        </div>
      </div>
    );
  }

  const tabs: { id: InputMode; label: string; icon: string }[] = [
    { id: 'manual', label: 'Manual',   icon: '⌨️' },
    { id: 'photo',  label: 'Upload Photo', icon: '🖼️' },
    { id: 'camera', label: 'Camera',   icon: '📷' },
    { id: 'info',   label: 'How to Measure', icon: 'ℹ️' },
  ];

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">➕ Add Reading</h1>
        <p className="page-subtitle">Enter manually, upload a photo, or use your camera — we'll read the numbers for you.</p>
      </div>

      {/* Mode tabs */}
      <div className="capture-tabs">
        {tabs.map(t => (
          <button
            key={t.id}
            className={`capture-tab${inputMode === t.id ? ' capture-tab--active' : ''}`}
            onClick={() => setInputMode(t.id)}
          >
            <span className="capture-tab-icon">{t.icon}</span>
            <span className="capture-tab-label">{t.label}</span>
          </button>
        ))}
      </div>

      {/* ── Info ──────────────────────────────────────────────────── */}
      {inputMode === 'info' && (
        <div className="card capture-card animate-fade-in">
          <h2 style={{ marginTop: 0 }}>📏 How to Take a Correct Reading</h2>
          {[
            ['1. Rest first',         'Sit quietly for 5 minutes before measuring.'],
            ['2. Sit correctly',       'Back straight, feet flat, arm at heart level.'],
            ['3. Empty bladder',       'Full bladder can raise readings by 10–15 mmHg.'],
            ['4. No caffeine/exercise','Avoid for 30 minutes before measuring.'],
            ['5. Two measurements',   'Take two readings, 1–2 minutes apart. Record both.'],
            ['6. Same time daily',    'Morning before medication is ideal for consistency.'],
          ].map(([title, desc]) => (
            <div key={title} className="capture-tip-row">
              <div className="capture-tip-title">{title}</div>
              <div className="capture-tip-desc">{desc}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Photo upload ───────────────────────────────────────────── */}
      {inputMode === 'photo' && (
        <div className="capture-layout">
          <div className="card capture-card animate-fade-in">
            <h2 style={{ marginTop: 0 }}>🖼️ Upload a Photo</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', fontSize: 'var(--font-size-sm)' }}>
              Take a clear photo of your BP monitor display and we'll extract the numbers automatically.
            </p>

            {!photoPreview ? (
              <div className="photo-drop-zone" onClick={() => fileInputRef.current?.click()}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📁</div>
                <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Click to choose a photo</div>
                <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>
                  Supports JPG, PNG, HEIC — from your gallery or files
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />
              </div>
            ) : (
              <div>
                <div className="photo-preview-wrap">
                  <img src={photoPreview} alt="Uploaded BP monitor" className="photo-preview-img" />
                </div>
                {ocrRunning && (
                  <div className="ocr-status ocr-status--running">
                    <span className="ocr-spinner" />
                    {ocrStatus}
                  </div>
                )}
                {ocrDone && (
                  <div className={`ocr-status ${ocrStatus.startsWith('✅') ? 'ocr-status--ok' : 'ocr-status--warn'}`}>
                    {ocrStatus}
                  </div>
                )}
                <button className="btn btn-secondary" onClick={retakePhoto} style={{ marginTop: '1rem', width: '100%' }}>
                  🔄 Choose Different Photo
                </button>
              </div>
            )}
          </div>
          <div>{renderFormAndPreview()}</div>
        </div>
      )}

      {/* ── Camera ────────────────────────────────────────────────── */}
      {inputMode === 'camera' && (
        <div className="capture-layout">
          <div className="card capture-card animate-fade-in">
            <h2 style={{ marginTop: 0 }}>📷 Live Camera</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', fontSize: 'var(--font-size-sm)' }}>
              Point your camera at your BP monitor display and press Capture.
            </p>

            {cameraError && (
              <div className="ocr-status ocr-status--warn" style={{ marginBottom: '1rem' }}>
                {cameraError}
              </div>
            )}

            {photoPreview ? (
              <div>
                <div className="photo-preview-wrap">
                  <img src={photoPreview} alt="Captured frame" className="photo-preview-img" />
                </div>
                {ocrRunning && (
                  <div className="ocr-status ocr-status--running">
                    <span className="ocr-spinner" />{ocrStatus}
                  </div>
                )}
                {ocrDone && (
                  <div className={`ocr-status ${ocrStatus.startsWith('✅') ? 'ocr-status--ok' : 'ocr-status--warn'}`}>
                    {ocrStatus}
                  </div>
                )}
                <button className="btn btn-secondary" onClick={retakePhoto} style={{ marginTop: '1rem', width: '100%' }}>
                  📷 Retake Photo
                </button>
              </div>
            ) : cameraActive ? (
              <div>
                <div className="camera-viewfinder">
                  <video ref={videoRef} autoPlay playsInline muted className="camera-video" />
                  <div className="camera-guide">
                    <div className="camera-guide-corner tl" /><div className="camera-guide-corner tr" />
                    <div className="camera-guide-corner bl" /><div className="camera-guide-corner br" />
                  </div>
                  <div className="camera-guide-label">Align monitor display in frame</div>
                </div>
                <canvas ref={canvasRef} style={{ display: 'none' }} />
                <button className="btn btn-primary" onClick={capturePhoto} style={{ width: '100%', marginTop: '1rem', padding: '1rem', fontSize: 'var(--font-size-lg)' }}>
                  📸 Capture Photo
                </button>
                <button className="btn btn-secondary" onClick={stopCamera} style={{ width: '100%', marginTop: '0.5rem' }}>
                  ✕ Stop Camera
                </button>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📷</div>
                <button className="btn btn-primary" onClick={startCamera} style={{ padding: '0.875rem 2.5rem', fontSize: 'var(--font-size-base)' }}>
                  📷 Start Camera
                </button>
                <p style={{ marginTop: '1rem', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                  Your camera stays on-device — no data is sent anywhere.
                </p>
              </div>
            )}
          </div>
          <div>{renderFormAndPreview()}</div>
        </div>
      )}

      {/* ── Manual ────────────────────────────────────────────────── */}
      {inputMode === 'manual' && (
        <div className="capture-layout">
          <div>{renderFormAndPreview()}</div>
          <div>
            {preview && (
              <div className="card" style={{
                padding: '1.75rem',
                border: `1px solid ${getBPCategoryColor(preview.label)}40`,
                background: `linear-gradient(135deg, var(--color-card), ${getBPCategoryColor(preview.label)}18)`,
              }}>
                <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)', marginBottom: '0.5rem' }}>Live Preview</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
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
                  fontSize: 'var(--font-size-sm)',
                  padding: '0.4rem 0.9rem',
                  marginBottom: '0.75rem',
                  whiteSpace: 'nowrap',
                }}>
                  {preview.label}
                </div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)', margin: 0 }}>{preview.advice}</p>
              </div>
            )}
            <div className="card" style={{ padding: '1.25rem', marginTop: preview ? '1rem' : 0 }}>
              <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>
                BP Reference Guide
              </div>
              {[
                { label: 'Normal',              sys: '<120',    dia: '<80',    color: '#22C55E' },
                { label: 'Elevated',            sys: '120–129', dia: '<80',    color: '#EAB308' },
                { label: 'High (Stage 1)',       sys: '130–139', dia: '80–89',  color: '#F97316' },
                { label: 'High (Stage 2)',       sys: '≥140',    dia: '≥90',    color: '#EF4444' },
                { label: 'Hypertensive Crisis',  sys: '>180',    dia: '>120',   color: '#DC2626' },
              ].map(b => (
                <div key={b.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', fontSize: '0.82rem', gap: '0.5rem' }}>
                  <span style={{ color: b.color, fontWeight: 600, whiteSpace: 'nowrap' }}>● {b.label}</span>
                  <span style={{ color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>{b.sys} / {b.dia}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ── Shared form (used by manual, photo, camera tabs) ──────────────────────
  function renderFormAndPreview() {
    return (
      <div className="card capture-card" style={{ padding: '2rem' }}>
        <h2 style={{ marginTop: 0, fontSize: 'var(--font-size-lg)' }}>
          {inputMode === 'manual' ? '⌨️ Enter Reading' : '✏️ Verify / Edit Values'}
        </h2>

        {/* BP values */}
        <div className="bp-inputs-grid">
          {[
            { id: 'inp-sys', label: 'Systolic',  hint: 'top number', val: systolic,  set: setSystolic,  placeholder: '120', color: '#EF4444', range: '60–250' },
            { id: 'inp-dia', label: 'Diastolic', hint: 'bottom number', val: diastolic, set: setDiastolic, placeholder: '80',  color: '#3B82F6', range: '40–150' },
            { id: 'inp-pul', label: 'Pulse',     hint: 'BPM',  val: pulse,     set: setPulse,     placeholder: '70',  color: '#06B6D4', range: '30–200' },
          ].map(f => (
            <div key={f.id} className="form-group">
              <label className="form-label" htmlFor={f.id}>
                {f.label} <span style={{ color: 'var(--color-text-subtle)', fontWeight: 400, fontSize: '0.8em' }}>({f.hint})</span>
              </label>
              <input
                id={f.id}
                className="form-input"
                type="number"
                inputMode="numeric"
                placeholder={f.placeholder}
                value={f.val}
                onChange={e => f.set(e.target.value)}
                style={{ textAlign: 'center', fontSize: 'var(--font-size-xl)', fontWeight: 700, color: f.color }}
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-subtle)', marginTop: '0.25rem', textAlign: 'center' }}>
                Range: {f.range}
              </div>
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
            placeholder="e.g. After exercise, felt dizzy…"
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
    );
  }
}
