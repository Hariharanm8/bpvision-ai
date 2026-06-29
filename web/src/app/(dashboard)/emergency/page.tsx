import Link from 'next/link';

export default function EmergencyPage() {
  return (
    <div className="page-content animate-fade-in-up" style={{ maxWidth: '800px', margin: '0 auto' }}>
      {/* Emergency Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(220,38,38,0.2), rgba(127,29,29,0.3))',
        border: '2px solid #DC2626',
        borderRadius: 'var(--radius-xl)',
        padding: '2.5rem',
        textAlign: 'center',
        marginBottom: '2rem',
        animation: 'pulseBorder 2s ease-in-out infinite',
      }}>
        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🚨</div>
        <h1 style={{ color: '#DC2626', fontSize: 'var(--font-size-3xl)', fontWeight: 900, marginBottom: '0.75rem' }}>
          Hypertensive Crisis Guide
        </h1>
        <p style={{ fontSize: 'var(--font-size-lg)', color: 'var(--color-text)' }}>
          If your reading is <strong>above 180/120 mmHg</strong>, take these steps immediately.
        </p>
      </div>

      {/* Symptoms Warning */}
      <div className="card" style={{ marginBottom: '1.5rem', border: '1px solid #EF4444' }}>
        <h2 style={{ marginBottom: '1rem', color: '#EF4444' }}>⚠️ Warning Signs Requiring Immediate Emergency Care</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          {[
            'Severe chest pain or pressure',
            'Sudden numbness in face/arms/legs',
            'Severe headache (worst of your life)',
            'Sudden difficulty speaking',
            'Vision changes or sudden blindness',
            'Sudden difficulty breathing',
            'Confusion or disorientation',
            'Severe nausea or vomiting',
          ].map((symptom, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem', background: 'rgba(239,68,68,0.1)', borderRadius: '8px', fontSize: 'var(--font-size-base)' }}>
              <span>🔴</span> {symptom}
            </div>
          ))}
        </div>
      </div>

      {/* Emergency Calls */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>📞 Emergency Contacts</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
          {[
            { label: 'Emergency Services', number: '112', icon: '🚑', color: '#DC2626' },
            { label: 'Ambulance (US)', number: '911', icon: '🚒', color: '#F97316' },
            { label: 'Poison Control', number: '1-800-222-1222', icon: '☠️', color: '#A855F7' },
          ].map(c => (
            <a
              key={c.label}
              href={`tel:${c.number}`}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.5rem',
                background: `${c.color}20`, border: `2px solid ${c.color}`,
                borderRadius: 'var(--radius-lg)', textDecoration: 'none', cursor: 'pointer',
                transition: 'all 0.2s ease', textAlign: 'center',
              }}
            >
              <span style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>{c.icon}</span>
              <strong style={{ color: c.color, fontSize: 'var(--font-size-xl)' }}>{c.number}</strong>
              <span style={{ color: 'var(--color-text-muted)', marginTop: '0.25rem', fontSize: '0.9rem' }}>{c.label}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Step by step */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>📋 Immediate Action Steps</h2>
        {[
          { step: 1, icon: '📞', action: 'Call emergency services (112/911) immediately if you have any warning symptoms above.', urgent: true },
          { step: 2, icon: '🧘', action: 'Sit or lie down in a comfortable position. Stay calm — stress raises BP further.', urgent: false },
          { step: 3, icon: '💊', action: 'If prescribed emergency BP medication, take it now. Do NOT take extra doses of regular medication.', urgent: false },
          { step: 4, icon: '🚫', action: 'Do not drive yourself to the hospital. Wait for emergency services or have someone drive you.', urgent: false },
          { step: 5, icon: '📱', action: 'Call a family member or emergency contact to stay with you.', urgent: false },
          { step: 6, icon: '📋', action: 'Prepare your medication list and recent BP readings to show the medical team.', urgent: false },
          { step: 7, icon: '🌬️', action: 'Practice slow, deep breathing — inhale 4 seconds, hold 4 seconds, exhale 6 seconds.', urgent: false },
        ].map(s => (
          <div key={s.step} style={{
            display: 'flex', gap: '1rem', padding: '1rem',
            background: s.urgent ? 'rgba(220,38,38,0.1)' : 'var(--color-surface)',
            borderRadius: '10px', marginBottom: '0.75rem',
            border: s.urgent ? '1px solid rgba(220,38,38,0.4)' : '1px solid var(--color-border)',
          }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '50%', flexShrink: 0,
              background: s.urgent ? '#DC2626' : 'var(--color-primary)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'white', fontSize: '1.1rem',
            }}>
              {s.step}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '1.3rem' }}>{s.icon}</span>
              <p style={{ fontSize: 'var(--font-size-base)', lineHeight: 1.5 }}>{s.action}</p>
            </div>
          </div>
        ))}
      </div>

      {/* BP Reading Ranges Reference */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>📊 Blood Pressure Reference Chart</h2>
        <div style={{ overflow: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Systolic</th>
                <th>Diastolic</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {[
                { cat: '✅ Normal', sys: '< 120', dia: '< 80', action: 'Maintain healthy lifestyle', color: '#22C55E' },
                { cat: '🟡 Elevated', sys: '120–129', dia: '< 80', action: 'Lifestyle changes', color: '#EAB308' },
                { cat: '🟠 Stage 1', sys: '130–139', dia: '80–89', action: 'Doctor consultation', color: '#F97316' },
                { cat: '🔴 Stage 2', sys: '≥ 140', dia: '≥ 90', action: 'Medical treatment required', color: '#EF4444' },
                { cat: '🆘 Crisis', sys: '> 180', dia: '> 120', action: '⚠️ CALL 911 IMMEDIATELY', color: '#DC2626' },
                { cat: '💜 Low BP', sys: '< 90', dia: '< 60', action: 'Seek medical attention', color: '#A855F7' },
              ].map(row => (
                <tr key={row.cat} style={{ background: `${row.color}08` }}>
                  <td><strong style={{ color: row.color }}>{row.cat}</strong></td>
                  <td style={{ fontWeight: 600 }}>{row.sys} mmHg</td>
                  <td style={{ fontWeight: 600 }}>{row.dia} mmHg</td>
                  <td style={{ color: row.cat.includes('Crisis') ? '#DC2626' : 'var(--color-text-muted)', fontWeight: row.cat.includes('Crisis') ? 700 : 400 }}>{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Return button */}
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <Link href="/" className="btn btn-outline" style={{ height: '52px' }}>
          ← Return to Dashboard
        </Link>
        <Link href="/chat" className="btn btn-ghost" style={{ height: '52px' }}>
          🤖 Ask AI Assistant
        </Link>
      </div>

      <div className="insight-disclaimer" style={{ marginTop: '1.5rem', textAlign: 'center' }}>
        ⚕️ This page provides general emergency guidance. Always call emergency services in a medical emergency. This is not a substitute for professional medical care.
      </div>
    </div>
  );
}
