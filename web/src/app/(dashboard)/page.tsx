'use client';
import Link from 'next/link';
import {
  readings,
  medications,
  alerts,
  average,
} from '@/lib/demoData';
import {
  classifyBP,
  calculateHealthScore,
  getHealthScoreColor,
  getHealthScoreLabel,
  formatReadingDate,
  formatReadingTime,
  getBPCategoryClass,
} from '@/lib/bpUtils';
import BPLineChart from '@/components/charts/BPLineChart';

export default function DashboardPage() {
  const last = readings[readings.length - 1];
  const cls = classifyBP(last.systolic, last.diastolic);
  const healthScore = calculateHealthScore(readings);
  const scoreColor = getHealthScoreColor(healthScore);
  const scoreLabel = getHealthScoreLabel(healthScore);

  const todayReadings = readings.filter(r => r.date === readings[readings.length - 1].date);
  const weekReadings = readings.slice(-14);
  const monthReadings = readings.slice(-30);

  const todayAvgSys = average(todayReadings.map(r => r.systolic));
  const todayAvgDia = average(todayReadings.map(r => r.diastolic));
  const weekAvgSys = average(weekReadings.map(r => r.systolic));
  const weekAvgDia = average(weekReadings.map(r => r.diastolic));
  const monthAvgSys = average(monthReadings.map(r => r.systolic));
  const monthAvgDia = average(monthReadings.map(r => r.diastolic));
  const allAvgSys = average(readings.map(r => r.systolic));
  const allAvgDia = average(readings.map(r => r.diastolic));

  const highest = readings.reduce((max, r) => r.systolic > max.systolic ? r : max, readings[0]);
  const lowest = readings.reduce((min, r) => r.systolic < min.systolic ? r : min, readings[0]);
  const avgPulse = average(readings.map(r => r.pulse));

  const isCrisis = cls.category === 'crisis';

  const aiInsights = [
    `Your average systolic has decreased by 24 mmHg over the past 2 weeks — excellent progress!`,
    `You tend to record slightly higher readings in the morning. Consider taking your medication before checking BP.`,
    `Medication adherence is above 90% — keep it up! This is making a real difference.`,
  ];

  const circumference = 2 * Math.PI * 44;
  const strokeDashoffset = circumference - (healthScore / 100) * circumference;

  return (
    <div className="page-content animate-fade-in-up">

      {/* Crisis Banner */}
      {isCrisis && (
        <div className="emergency-banner" style={{ marginBottom: '2rem' }}>
          <div className="flex items-center gap-4">
            <span style={{ fontSize: '2rem' }}>🚨</span>
            <div>
              <strong style={{ color: 'var(--color-crisis)', fontSize: 'var(--font-size-lg)' }}>
                Hypertensive Crisis Detected
              </strong>
              <p className="text-muted">Your last reading is dangerously high. Please seek medical attention immediately.</p>
            </div>
            <Link href="/emergency" className="btn btn-danger" style={{ marginLeft: 'auto' }}>
              Emergency Guide →
            </Link>
          </div>
        </div>
      )}

      {/* ── Current Reading ───────────────────────────────────── */}
      <div className="section">
        <div className="current-reading-card animate-pulse-bp" style={{
          background: `linear-gradient(135deg, ${cls.bgColor}, var(--color-card))`,
          borderColor: cls.borderColor,
        }}>
          <div className="current-reading-top">
            <div>
              <p className="current-reading-label">Latest Reading</p>
              <p className="current-reading-meta">{formatReadingDate(last.date)} at {last.time} · {last.source === 'ocr' ? '📷 OCR' : '✏️ Manual'}</p>
            </div>
            <span className={`badge ${getBPCategoryClass(cls.category)}`}>{cls.label}</span>
          </div>

          <div className="current-reading-numbers">
            <div className="reading-number-group">
              <span className="reading-number-value" style={{ color: cls.color }}>
                {last.systolic}
              </span>
              <span className="reading-number-label">SYS</span>
            </div>
            <div className="reading-number-divider">/</div>
            <div className="reading-number-group">
              <span className="reading-number-value" style={{ color: cls.color, fontSize: 'var(--font-size-4xl)' }}>
                {last.diastolic}
              </span>
              <span className="reading-number-label">DIA</span>
            </div>
            <div className="reading-number-pulse-group">
              <span className="reading-pulse-value animate-heartbeat">♥ {last.pulse}</span>
              <span className="reading-number-label">PULSE / min</span>
            </div>
          </div>

          <div className="current-reading-advice">
            <span>{cls.description}</span>
            <span className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>{cls.advice}</span>
          </div>

          <div className="current-reading-actions">
            <Link href="/capture" className="btn btn-primary">+ Add New Reading</Link>
            <Link href="/analytics" className="btn btn-ghost">View Analytics →</Link>
          </div>
        </div>
      </div>

      {/* ── Stats Grid ─────────────────────────────────────────── */}
      <div className="section">
        <h2 className="section-title">📈 Averages & Stats</h2>
        <div className="stats-grid">

          {/* Health Score */}
          <div className="stat-card stat-card-score animate-scale-in">
            <div className="health-gauge-wrapper">
              <svg viewBox="0 0 100 100" className="health-gauge-svg">
                <circle cx="50" cy="50" r="44" fill="none" stroke="var(--color-border)" strokeWidth="8" />
                <circle
                  cx="50" cy="50" r="44" fill="none"
                  stroke={scoreColor} strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                  style={{ transition: 'stroke-dashoffset 1.2s ease' }}
                />
                <text x="50" y="44" textAnchor="middle" fill={scoreColor} fontSize="20" fontWeight="800">{healthScore}</text>
                <text x="50" y="60" textAnchor="middle" fill="var(--color-text-muted)" fontSize="7">{scoreLabel}</text>
              </svg>
            </div>
            <p className="stat-card-label">Health Score</p>
          </div>

          {/* Today */}
          <div className="stat-card animate-scale-in delay-100">
            <div className="stat-card-icon">📅</div>
            <div className="stat-card-value">{todayAvgSys}<span className="stat-unit">/{todayAvgDia}</span></div>
            <div className="stat-card-label">Today's Average</div>
            <div className="stat-card-sub text-muted">mmHg</div>
          </div>

          {/* Week */}
          <div className="stat-card animate-scale-in delay-200">
            <div className="stat-card-icon">📆</div>
            <div className="stat-card-value">{weekAvgSys}<span className="stat-unit">/{weekAvgDia}</span></div>
            <div className="stat-card-label">Weekly Average</div>
            <div className="stat-card-sub text-muted">mmHg</div>
          </div>

          {/* Month */}
          <div className="stat-card animate-scale-in delay-300">
            <div className="stat-card-icon">🗓️</div>
            <div className="stat-card-value">{monthAvgSys}<span className="stat-unit">/{monthAvgDia}</span></div>
            <div className="stat-card-label">Monthly Average</div>
            <div className="stat-card-sub text-muted">mmHg</div>
          </div>

          {/* Overall */}
          <div className="stat-card animate-scale-in delay-400">
            <div className="stat-card-icon">📊</div>
            <div className="stat-card-value">{allAvgSys}<span className="stat-unit">/{allAvgDia}</span></div>
            <div className="stat-card-label">All-Time Average</div>
            <div className="stat-card-sub text-muted">mmHg · {readings.length} readings</div>
          </div>

          {/* Highest */}
          <div className="stat-card animate-scale-in delay-100">
            <div className="stat-card-icon">⬆️</div>
            <div className="stat-card-value" style={{ color: 'var(--color-stage2)' }}>{highest.systolic}<span className="stat-unit">/{highest.diastolic}</span></div>
            <div className="stat-card-label">Highest Reading</div>
            <div className="stat-card-sub text-muted">{formatReadingDate(highest.date)}</div>
          </div>

          {/* Lowest */}
          <div className="stat-card animate-scale-in delay-200">
            <div className="stat-card-icon">⬇️</div>
            <div className="stat-card-value" style={{ color: 'var(--color-normal)' }}>{lowest.systolic}<span className="stat-unit">/{lowest.diastolic}</span></div>
            <div className="stat-card-label">Lowest Reading</div>
            <div className="stat-card-sub text-muted">{formatReadingDate(lowest.date)}</div>
          </div>

          {/* Avg Pulse */}
          <div className="stat-card animate-scale-in delay-300">
            <div className="stat-card-icon animate-heartbeat">♥</div>
            <div className="stat-card-value" style={{ color: 'var(--color-accent)' }}>{avgPulse}</div>
            <div className="stat-card-label">Average Pulse</div>
            <div className="stat-card-sub text-muted">beats per minute</div>
          </div>
        </div>
      </div>

      {/* ── Quick Actions ──────────────────────────────────────── */}
      <div className="section">
        <h2 className="section-title">⚡ Quick Actions</h2>
        <div className="quick-actions-grid">
          <Link href="/capture" className="quick-action-btn quick-action-primary">
            <span className="quick-action-icon">📷</span>
            <span className="quick-action-label">Scan BP Monitor</span>
            <span className="quick-action-sub">Upload image for OCR</span>
          </Link>
          <Link href="/capture#manual" className="quick-action-btn">
            <span className="quick-action-icon">✏️</span>
            <span className="quick-action-label">Manual Entry</span>
            <span className="quick-action-sub">Type in your reading</span>
          </Link>
          <Link href="/chat" className="quick-action-btn">
            <span className="quick-action-icon">🤖</span>
            <span className="quick-action-label">Ask AI Assistant</span>
            <span className="quick-action-sub">Get health insights</span>
          </Link>
          <Link href="/emergency" className="quick-action-btn quick-action-danger">
            <span className="quick-action-icon">🚨</span>
            <span className="quick-action-label">Emergency Guide</span>
            <span className="quick-action-sub">Crisis instructions</span>
          </Link>
        </div>
      </div>

      {/* ── AI Insights ────────────────────────────────────────── */}
      <div className="section">
        <h2 className="section-title">🤖 AI Health Insights</h2>
        <div className="insights-list">
          {aiInsights.map((insight, i) => (
            <div key={i} className={`insight-card animate-fade-in delay-${(i + 1) * 100}`}>
              <span className="insight-icon">💡</span>
              <p className="insight-text">{insight}</p>
            </div>
          ))}
          <div className="insight-disclaimer">
            ℹ️ These insights are for informational purposes only and do not constitute medical advice. Always consult your healthcare provider.
          </div>
        </div>
      </div>

      {/* ── Trend Chart Preview ─────────────────────────────────── */}
      <div className="section">
        <div className="flex items-center justify-between" style={{ marginBottom: '1rem' }}>
          <h2 className="section-title" style={{ marginBottom: 0 }}>📈 Recent Trend</h2>
          <Link href="/analytics" className="btn btn-ghost btn-sm">Full Analytics →</Link>
        </div>
        <div className="card" style={{ padding: '1.5rem' }}>
          <BPLineChart readings={readings} height={280} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* ── Medications ─────────────────────────────────────── */}
        <div className="section">
          <h2 className="section-title">💊 Medications</h2>
          <div className="card">
            {medications.map((med) => (
              <div key={med.id} className="medication-item">
                <div className="med-color-dot" style={{ background: 'var(--color-primary)' }} />
                <div className="med-info">
                  <strong>{med.name}</strong>
                  <span className="text-muted">{med.dose} · {med.schedule}</span>
                </div>
                <div className="med-adherence">
                  <span style={{ color: med.adherence >= 90 ? 'var(--color-normal)' : 'var(--color-warning)' }}>
                    {med.adherence}%
                  </span>
                  <span className="text-subtle" style={{ fontSize: '0.85rem' }}>adherence</span>
                </div>
                <div className={`badge ${med.adherence >= 90 ? 'badge-normal' : 'badge-elevated'}`}>
                  Next: {med.nextDose}
                </div>
              </div>
            ))}
            <Link href="/medications" className="btn btn-ghost" style={{ marginTop: '0.75rem', width: '100%' }}>
              Manage Medications →
            </Link>
          </div>
        </div>

        {/* ── Alerts ──────────────────────────────────────────── */}
        <div className="section">
          <h2 className="section-title">🔔 Recent Alerts</h2>
          <div className="card">
            {alerts.map((alert, i) => (
              <div key={i} className="alert-item">
                <span className="alert-dot" style={{
                  background: i === 1 ? 'var(--color-warning)' : 'var(--color-normal)'
                }} />
                <p>{alert}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Recent Readings Table ───────────────────────────────── */}
      <div className="section">
        <div className="flex items-center justify-between" style={{ marginBottom: '1rem' }}>
          <h2 className="section-title" style={{ marginBottom: 0 }}>📋 Recent Readings</h2>
          <Link href="/history" className="btn btn-ghost btn-sm">View All →</Link>
        </div>
        <div className="card" style={{ overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>SYS / DIA</th>
                <th>Pulse</th>
                <th>Status</th>
                <th>Source</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {[...readings].reverse().slice(0, 8).map((r) => {
                const c = classifyBP(r.systolic, r.diastolic);
                return (
                  <tr key={r.id}>
                    <td>
                      <div>{formatReadingDate(r.date)}</div>
                      <div className="text-muted" style={{ fontSize: '0.85rem' }}>{r.time}</div>
                    </td>
                    <td>
                      <strong style={{ color: c.color, fontSize: 'var(--font-size-lg)' }}>
                        {r.systolic}/{r.diastolic}
                      </strong>
                      <span className="text-muted"> mmHg</span>
                    </td>
                    <td><span className="animate-heartbeat">♥</span> {r.pulse}</td>
                    <td><span className={`badge ${getBPCategoryClass(c.category)}`}>{c.shortLabel}</span></td>
                    <td className="text-muted">{r.source === 'ocr' ? '📷 OCR' : '✏️ Manual'}</td>
                    <td className="text-muted" style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.notes || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
