'use client';
import { useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const MOODS = ['😊 Very Good', '🙂 Good', '😐 Neutral', '😟 Bad', '😔 Very Bad'];
const SYMPTOMS = ['Headache', 'Dizziness', 'Chest Pain', 'Shortness of Breath', 'Fatigue', 'Nausea', 'Blurred Vision', 'Palpitations'];

interface LifestyleEntry {
  day: string;
  sleep: number;
  stress: number;
  steps: number;
  sys: number;
}

export default function LifestylePage() {
  const [activeTab, setActiveTab] = useState<'log' | 'correlation'>('log');
  const [sleep,    setSleep]    = useState(7);
  const [stress,   setStress]   = useState(4);
  const [water,    setWater]    = useState(2000);
  const [weight,   setWeight]   = useState('');
  const [exercise, setExercise] = useState(30);
  const [mood,     setMood]     = useState(MOODS[1]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [salt,   setSalt]   = useState('normal');
  const [saved,  setSaved]  = useState(false);
  const [entries, setEntries] = useState<LifestyleEntry[]>([]);

  const toggleSymptom = (s: string) => setSelectedSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date();
    const dayName = today.toLocaleDateString('en-US', { weekday: 'short' });
    setEntries(prev => [
      ...prev.filter(e => e.day !== dayName),
      { day: dayName, sleep, stress, steps: exercise * 100, sys: 0 },
    ]);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const correlationData = entries;

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">🏃 Lifestyle Tracker</h1>
        <p className="page-subtitle">Track daily habits that affect your blood pressure</p>
      </div>

      <div className="tab-bar" style={{ marginBottom: '2rem' }}>
        <button className={`tab-btn ${activeTab === 'log' ? 'tab-btn-active' : ''}`} onClick={() => setActiveTab('log')}>Today&apos;s Log</button>
        <button className={`tab-btn ${activeTab === 'correlation' ? 'tab-btn-active' : ''}`} onClick={() => setActiveTab('correlation')}>Lifestyle vs BP</button>
      </div>

      {activeTab === 'log' && (
        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>

            {/* Sleep */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>😴 Sleep</h3>
              <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 800, color: sleep >= 7 ? 'var(--color-normal)' : 'var(--color-warning)' }}>{sleep}h</span>
              </div>
              <input type="range" min={0} max={12} step={0.5} value={sleep} onChange={e => setSleep(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--color-primary)' }} />
              <div className="flex justify-between text-muted" style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
                <span>0h</span><span>6h (recommended: 7-9h)</span><span>12h</span>
              </div>
            </div>

            {/* Stress */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>😤 Stress Level</h3>
              <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 800, color: stress <= 3 ? 'var(--color-normal)' : stress <= 6 ? 'var(--color-warning)' : 'var(--color-danger)' }}>
                  {stress}/10
                </span>
              </div>
              <input type="range" min={1} max={10} value={stress} onChange={e => setStress(Number(e.target.value))} style={{ width: '100%', accentColor: stress <= 3 ? '#22C55E' : stress <= 6 ? '#EAB308' : '#EF4444' }} />
              <div className="flex justify-between text-muted" style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
                <span>Relaxed</span><span>Moderate</span><span>Very Stressed</span>
              </div>
            </div>

            {/* Water */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>💧 Water Intake</h3>
              <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 800, color: water >= 2000 ? 'var(--color-accent)' : 'var(--color-warning)' }}>
                  {(water / 1000).toFixed(1)}L
                </span>
              </div>
              <input type="range" min={0} max={4000} step={250} value={water} onChange={e => setWater(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
              <div className="flex justify-between text-muted" style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
                <span>0L</span><span>Target: 2L</span><span>4L</span>
              </div>
            </div>

            {/* Exercise */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>🏋️ Exercise</h3>
              <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 800, color: exercise >= 30 ? 'var(--color-normal)' : 'var(--color-warning)' }}>
                  {exercise} min
                </span>
              </div>
              <input type="range" min={0} max={120} step={5} value={exercise} onChange={e => setExercise(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--color-normal)' }} />
              <div className="flex justify-between text-muted" style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
                <span>0</span><span>Target: 30 min</span><span>120 min</span>
              </div>
            </div>

            {/* Weight */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>⚖️ Weight (optional)</h3>
              <input type="number" className="form-input" placeholder="kg" value={weight} onChange={e => setWeight(e.target.value)} style={{ fontSize: 'var(--font-size-xl)', textAlign: 'center' }} />
            </div>

            {/* Salt Intake */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>🧂 Salt Intake</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                {['low', 'normal', 'high', 'very_high'].map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSalt(s)}
                    className={`btn ${salt === s ? 'btn-primary' : 'btn-outline'}`}
                    style={{ height: '44px' }}
                  >
                    {s === 'low' ? '🟢 Low' : s === 'normal' ? '🟡 Normal' : s === 'high' ? '🟠 High' : '🔴 Very High'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mood */}
          <div className="card" style={{ marginTop: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>😊 Mood</h3>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {MOODS.map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`btn ${mood === m ? 'btn-primary' : 'btn-outline'}`}
                  style={{ height: '48px', fontSize: 'var(--font-size-base)' }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Symptoms */}
          <div className="card" style={{ marginTop: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>🩺 Symptoms (if any)</h3>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {SYMPTOMS.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSymptom(s)}
                  className={`badge ${selectedSymptoms.includes(s) ? 'badge-stage1' : ''}`}
                  style={{ cursor: 'pointer', padding: '0.4rem 0.8rem', border: '1px solid var(--color-border)', fontSize: '0.9rem' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            {saved ? (
              <div className="alert alert-success animate-scale-in">✅ Lifestyle entry saved for today!</div>
            ) : (
              <button type="submit" className="btn btn-primary" style={{ width: '100%', height: '60px', fontSize: 'var(--font-size-lg)' }}>
                💾 Save Today&apos;s Lifestyle Entry
              </button>
            )}
          </div>
        </form>
      )}

      {activeTab === 'correlation' && (
        <div>
          {correlationData.length === 0 ? (
            <div className="empty-state" style={{ padding: '3rem 2rem' }}>
              <div className="empty-state-icon">📊</div>
              <h2>No lifestyle data yet</h2>
              <p>Save a few daily entries in the &quot;Today&apos;s Log&quot; tab to see how your lifestyle correlates with your blood pressure.</p>
            </div>
          ) : (
            <>
              <div className="insight-card" style={{ marginBottom: '2rem' }}>
                <span className="insight-icon">🤖</span>
                <p className="insight-text">
                  Track sleep, stress and exercise daily to discover how your lifestyle affects your blood pressure.
                </p>
              </div>
              <div className="card" style={{ padding: '1.5rem' }}>
                <h3 style={{ marginBottom: '1.5rem' }}>Sleep &amp; Stress vs Exercise</h3>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={correlationData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="day" stroke="var(--color-text-subtle)" tick={{ fontSize: 13 }} />
                    <YAxis stroke="var(--color-text-subtle)" tick={{ fontSize: 13 }} />
                    <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '10px' }} />
                    <Legend />
                    <Bar dataKey="sleep"  name="Sleep (hrs)"    fill="#3B82F6" radius={[4,4,0,0]} />
                    <Bar dataKey="stress" name="Stress (1-10)"  fill="#F97316" radius={[4,4,0,0]} />
                    <Bar dataKey="steps"  name="Exercise (×100)" fill="#22C55E" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
