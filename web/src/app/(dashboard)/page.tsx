'use client';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { classifyBP, getBPCategoryColor } from '@/lib/bpUtils';

export default function DashboardPage() {
  const { user, readings } = useApp();

  // ── Empty State ───────────────────────────────────────────────────────────
  if (readings.length === 0) {
    return (
      <div className="page-content animate-fade-in-up">
        <div className="page-header">
          <h1 className="page-title">🏠 Dashboard</h1>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">🩺</div>
          <h2>No readings yet</h2>
          <p>
            Add your first blood pressure reading to start seeing your dashboard,
            trends, and AI insights. It only takes a few seconds!
          </p>
          <Link href="/capture" className="btn btn-primary" style={{ marginTop: '0.5rem', fontSize: 'var(--font-size-base)', padding: '0.875rem 2rem' }}>
            + Add First Reading
          </Link>
        </div>
      </div>
    );
  }

  // ── Computed stats ────────────────────────────────────────────────────────
  const sorted    = [...readings].sort((a, b) => `${a.date}T${a.time}` < `${b.date}T${b.time}` ? -1 : 1);
  const latest    = sorted[sorted.length - 1];
  const prev      = sorted.length >= 2 ? sorted[sorted.length - 2] : null;
  const last7     = sorted.slice(-7);
  const last30    = sorted.slice(-30);

  const avg = (arr: number[]) => arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : 0;

  const avgSys7  = avg(last7.map(r => r.systolic));
  const avgDia7  = avg(last7.map(r => r.diastolic));
  const avgPulse = avg(last30.map(r => r.pulse));

  const latestClass = classifyBP(latest.systolic, latest.diastolic);
  const latestColor = getBPCategoryColor(latestClass.label);

  // Count by status
  const statusCount: Record<string, number> = {};
  last30.forEach(r => {
    const s = classifyBP(r.systolic, r.diastolic).label;
    statusCount[s] = (statusCount[s] || 0) + 1;
  });
  const mostCommon = Object.entries(statusCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';

  // Trend arrow
  const sysDelta = prev ? latest.systolic - prev.systolic : 0;
  const diaDelta = prev ? latest.diastolic - prev.diastolic : 0;

  // Recent 5 readings for mini table
  const recent5 = sorted.slice(-5).reverse();

  // Alerts
  const alerts: { icon: string; text: string; severity: 'warning' | 'crisis' | 'info' }[] = [];
  if (latest.systolic >= 180 || latest.diastolic >= 120) {
    alerts.push({ icon: '🚨', text: 'Hypertensive Crisis! Seek emergency care immediately.', severity: 'crisis' });
  } else if (latest.systolic >= 140 || latest.diastolic >= 90) {
    alerts.push({ icon: '⚠️', text: 'High blood pressure detected. Please consult your doctor.', severity: 'warning' });
  }
  if (avgSys7 > avgSys7 * 1.05) {
    alerts.push({ icon: '📈', text: 'Your 7-day systolic average is trending upward.', severity: 'info' });
  }

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">🏠 Dashboard</h1>
        <p className="page-subtitle">Welcome back, {user?.name?.split(' ')[0]}. Here's your health summary.</p>
      </div>

      {/* Alerts */}
      {alerts.map((a, i) => (
        <div key={i} className={`alert alert-${a.severity}`} style={{ marginBottom: '1rem' }}>
          <span>{a.icon}</span>
          <span>{a.text}</span>
          {a.severity === 'crisis' && (
            <Link href="/emergency" className="btn btn-sm" style={{ background: '#DC2626', color: '#fff', marginLeft: 'auto' }}>
              Emergency Info →
            </Link>
          )}
        </div>
      ))}

      {/* Latest Reading — hero card */}
      <div className="card" style={{
        padding: '2rem',
        marginBottom: '1.5rem',
        background: `linear-gradient(135deg, var(--color-card) 0%, ${latestColor}18 100%)`,
        border: `1px solid ${latestColor}40`,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)', marginBottom: '0.5rem' }}>
              Latest Reading — {latest.date} at {latest.time}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem' }}>
              <span style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: 900, color: latestColor, lineHeight: 1 }}>
                {latest.systolic}
              </span>
              <span style={{ fontSize: '1.75rem', color: 'var(--color-text-subtle)', fontWeight: 300 }}>/</span>
              <span style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, color: latestColor, lineHeight: 1 }}>
                {latest.diastolic}
              </span>
              <span style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>mmHg</span>
            </div>
            <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span className="badge" style={{ background: `${latestColor}20`, color: latestColor, border: `1px solid ${latestColor}40` }}>
                {latestClass.label}
              </span>
              <span className="badge" style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)' }}>
                💓 {latest.pulse} bpm
              </span>
              {prev && (
                <span className="badge" style={{
                  background: 'var(--color-surface)',
                  color: sysDelta > 5 ? 'var(--color-warning)' : sysDelta < -5 ? 'var(--color-normal)' : 'var(--color-text-muted)',
                }}>
                  {sysDelta > 0 ? '▲' : sysDelta < 0 ? '▼' : '→'} {Math.abs(sysDelta)} from previous
                </span>
              )}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <Link href="/capture" className="btn btn-primary" style={{ display: 'block', marginBottom: '0.5rem' }}>
              + Add Reading
            </Link>
            <Link href="/analytics" className="btn btn-secondary" style={{ display: 'block', fontSize: 'var(--font-size-sm)' }}>
              View Trends →
            </Link>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        {[
          { label: '7-Day Avg Systolic',  value: avgSys7,    unit: 'mmHg', icon: '📊', color: '#EF4444' },
          { label: '7-Day Avg Diastolic', value: avgDia7,    unit: 'mmHg', icon: '📉', color: '#3B82F6' },
          { label: 'Avg Pulse (30d)',      value: avgPulse,   unit: 'bpm',  icon: '💓', color: '#06B6D4' },
          { label: 'Total Readings',       value: readings.length, unit: 'records', icon: '📋', color: '#22C55E' },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>{s.icon}</div>
            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>{s.unit}</div>
            <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Recent readings table */}
      <div className="section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="section-title" style={{ margin: 0 }}>📋 Recent Readings</h2>
          <Link href="/history" style={{ color: 'var(--color-primary)', fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>
            View All →
          </Link>
        </div>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Systolic</th>
                  <th>Diastolic</th>
                  <th>Pulse</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent5.map(r => {
                  const cls   = classifyBP(r.systolic, r.diastolic);
                  const color = getBPCategoryColor(cls.label);
                  return (
                    <tr key={r.id}>
                      <td style={{ color: 'var(--color-text-muted)' }}>{r.date} {r.time}</td>
                      <td style={{ fontWeight: 700, color: '#EF4444' }}>{r.systolic}</td>
                      <td style={{ fontWeight: 700, color: '#3B82F6' }}>{r.diastolic}</td>
                      <td style={{ color: '#06B6D4' }}>{r.pulse}</td>
                      <td>
                        <span className="badge" style={{ background: `${color}20`, color, border: `1px solid ${color}40`, fontSize: '0.78rem' }}>
                          {cls.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Most common status in last 30 days */}
      {last30.length > 0 && (
        <div className="section">
          <h2 className="section-title">🤖 Quick Insight</h2>
          <div className="card insight-card">
            <span className="insight-icon">📊</span>
            <p className="insight-text">
              In your last {last30.length} readings, your most frequent blood pressure status is{' '}
              <strong style={{ color: getBPCategoryColor(mostCommon) }}>{mostCommon}</strong>.
              {last30.length < 7
                ? ' Keep adding readings to get more accurate trends and AI analysis.'
                : ' Keep tracking consistently for better insights.'}
            </p>
          </div>
          <div className="insight-disclaimer">
            ℹ️ AI insights are informational only. Always consult a qualified healthcare professional.
          </div>
        </div>
      )}
    </div>
  );
}
