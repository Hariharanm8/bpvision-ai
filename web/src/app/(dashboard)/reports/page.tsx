'use client';
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { classifyBP } from '@/lib/bpUtils';

const REPORT_TYPES = [
  { id: 'daily', icon: '📅', label: 'Daily Report', desc: "Today's readings and summary" },
  { id: 'weekly', icon: '📆', label: 'Weekly Report', desc: "7-day trends and averages" },
  { id: 'monthly', icon: '🗓️', label: 'Monthly Report', desc: "30-day comprehensive analysis" },
  { id: 'doctor', icon: '🩺', label: 'Doctor Report', desc: "Clinical summary for your physician" },
  { id: 'yearly', icon: '📊', label: 'Yearly Report', desc: "Annual health overview" },
];

export default function ReportsPage() {
  const { readings, user } = useApp();
  const [selectedType,   setSelectedType]   = useState('monthly');
  const [selectedFormat, setSelectedFormat] = useState('csv');
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 10);
  });
  const [dateTo,     setDateTo]     = useState(() => new Date().toISOString().slice(0, 10));
  const [generating, setGenerating] = useState(false);
  const [generated,  setGenerated]  = useState(false);
  const [genReports, setGenReports] = useState<Array<{ name: string; range: string; format: string; id: string }>>([]);

  const handleGenerate = async () => {
    setGenerating(true);
    await new Promise(r => setTimeout(r, 1800));

    // Build the actual report as JSON/CSV from real readings
    const filtered = readings.filter(r => r.date >= dateFrom && r.date <= dateTo);

    if (selectedFormat === 'csv' || selectedFormat === 'json') {
      const label = REPORT_TYPES.find(t => t.id === selectedType)?.label ?? 'Report';
      let content: string;
      let mime: string;
      let ext: string;

      if (selectedFormat === 'csv') {
        content = 'Date,Time,Systolic,Diastolic,Pulse,Status,Notes\n' +
          filtered.map(r => {
            const s = classifyBP(r.systolic, r.diastolic).label;
            return `${r.date},${r.time},${r.systolic},${r.diastolic},${r.pulse},"${s}","${r.notes || ''}"`;
          }).join('\n');
        mime = 'text/csv'; ext = 'csv';
      } else {
        content = JSON.stringify({ user: user?.name, generatedAt: new Date().toISOString(), dateFrom, dateTo, readings: filtered }, null, 2);
        mime = 'application/json'; ext = 'json';
      }

      const blob = new Blob([content], { type: mime });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url;
      a.download = `bpvision-${selectedType}-${dateFrom}-to-${dateTo}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);

      setGenReports(prev => [{ name: label, range: `${dateFrom} → ${dateTo}`, format: ext.toUpperCase(), id: Date.now().toString() }, ...prev]);
    } else {
      // PDF: just record it as pending for now (no PDF library in frontend)
      const label = REPORT_TYPES.find(t => t.id === selectedType)?.label ?? 'Report';
      setGenReports(prev => [{ name: label + ' (PDF)', range: `${dateFrom} → ${dateTo}`, format: 'PDF', id: Date.now().toString() }, ...prev]);
    }

    setGenerating(false);
    setGenerated(true);
  };

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">📄 Reports</h1>
        <p className="page-subtitle">Generate health reports to share with your doctor or for personal records</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        {/* Generator */}
        <div>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Generate New Report</h2>

            {/* Type */}
            <div className="form-group">
              <label className="form-label">Report Type</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {REPORT_TYPES.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedType(t.id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem',
                      padding: '0.85rem 1rem', borderRadius: 'var(--radius-md)',
                      border: `1px solid ${selectedType === t.id ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: selectedType === t.id ? 'var(--color-primary-subtle)' : 'var(--color-surface)',
                      cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s ease',
                    }}
                  >
                    <span style={{ fontSize: '1.4rem' }}>{t.icon}</span>
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--color-text)', fontSize: 'var(--font-size-base)' }}>{t.label}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{t.desc}</div>
                    </div>
                    {selectedType === t.id && <span style={{ marginLeft: 'auto', color: 'var(--color-primary)' }}>✓</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Date Range */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">From Date</label>
                <input type="date" className="form-input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">To Date</label>
                <input type="date" className="form-input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
              </div>
            </div>

            {/* Format */}
            <div className="form-group">
              <label className="form-label">Export Format</label>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                {[
                  { id: 'pdf', label: '📕 PDF', desc: 'Best for doctors' },
                  { id: 'excel', label: '📗 Excel', desc: 'Detailed data' },
                  { id: 'csv', label: '📄 CSV', desc: 'Raw data export' },
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFormat(f.id)}
                    style={{
                      flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', border: `1px solid ${selectedFormat === f.id ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: selectedFormat === f.id ? 'var(--color-primary-subtle)' : 'var(--color-surface)', cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{f.label}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{f.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {generated ? (
              <div className="alert alert-success animate-scale-in" style={{ marginTop: '1rem' }}>
                <div style={{ fontWeight: 600 }}>✅ Report Generated!</div>
                <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.75rem' }}>
                  <button className="btn btn-primary btn-sm">⬇️ Download</button>
                  <button className="btn btn-ghost btn-sm">📧 Email to Doctor</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setGenerated(false)}>Generate Another</button>
                </div>
              </div>
            ) : (
              <button
                className="btn btn-primary"
                style={{ width: '100%', height: '56px', fontSize: 'var(--font-size-lg)', marginTop: '1rem' }}
                onClick={handleGenerate}
                disabled={generating}
              >
                {generating ? (
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
                    <span className="animate-spin" style={{ display: 'inline-block' }}>⏳</span>
                    Generating Report...
                  </span>
                ) : (
                  '📄 Generate Report'
                )}
              </button>
            )}
          </div>

          {/* Doctor Report Info */}
          {selectedType === 'doctor' && (
            <div className="insight-card animate-fade-in">
              <span className="insight-icon">🩺</span>
              <div>
                <strong>Doctor Report includes:</strong>
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.2rem', color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
                  <li>BP readings summary with clinical ranges</li>
                  <li>Medication list and adherence rates</li>
                  <li>Lifestyle factors overview</li>
                  <li>AI-generated trend analysis</li>
                  <li>Risk factor assessment</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* History */}
        <div>
          <h2 style={{ marginBottom: '1.5rem' }}>📁 Generated Reports</h2>
          <div className="card" style={{ padding: genReports.length === 0 ? '2rem' : 0, overflow: 'hidden' }}>
            {genReports.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>📄</div>
                <p>No reports generated yet.<br />Generate a report to see it here.</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead><tr><th>Report</th><th>Date Range</th><th>Format</th></tr></thead>
                  <tbody>
                    {genReports.map(r => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 600 }}>{r.name}</td>
                        <td style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>{r.range}</td>
                        <td><span className="badge" style={{ background: 'var(--color-surface)', color: 'var(--color-text-muted)' }}>{r.format}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Tips */}
          <div className="card" style={{ marginTop: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>💡 Report Tips</h3>
            {[
              { icon: '🩺', text: 'Use the Doctor Report format when visiting your physician — it includes clinical ranges.' },
              { icon: '📊', text: 'Monthly reports are ideal for tracking long-term progress.' },
              { icon: '📧', text: 'You can email reports directly to your healthcare provider.' },
              { icon: '🔒', text: 'All reports contain only your data and are generated locally.' },
            ].map((tip, i) => (
              <div key={i} style={{ display: 'flex', gap: '0.75rem', padding: '0.6rem 0', borderBottom: i < 3 ? '1px solid var(--color-border-subtle)' : 'none' }}>
                <span>{tip.icon}</span>
                <p className="text-muted" style={{ fontSize: '0.95rem' }}>{tip.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
