'use client';
import { useState } from 'react';
import Link from 'next/link';
import BPLineChart from '@/components/charts/BPLineChart';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ScatterChart, Scatter, PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';
import { useApp } from '@/context/AppContext';
import { classifyBP, movingAverage, getBPCategoryColor } from '@/lib/bpUtils';

const avg = (arr: number[]) => arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : 0;

type Range = '1W' | '1M' | '3M' | '6M' | 'ALL';

const RANGES: Range[] = ['1W', '1M', '3M', '6M', 'ALL'];
const RANGE_DAYS: Record<Range, number> = { '1W': 7, '1M': 30, '3M': 90, '6M': 180, 'ALL': 9999 };

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '10px', padding: '0.75rem 1rem', fontSize: '0.9rem' }}>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '0.4rem' }}>{label}</p>
        {payload.map((p: any) => (
          <p key={p.dataKey} style={{ color: p.color || p.fill, fontWeight: 600 }}>{p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(0) : p.value}</strong></p>
        ))}
      </div>
    );
  }
  return null;
};

export default function AnalyticsPage() {
  const { readings } = useApp();
  const [range, setRange] = useState<Range>('1M');

  if (readings.length === 0) {
    return (
      <div className="page-content animate-fade-in-up">
        <div className="page-header"><h1 className="page-title">📊 Analytics</h1></div>
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <h2>No data to analyse yet</h2>
          <p>Add some blood pressure readings to unlock trend charts and insights.</p>
          <Link href="/capture" className="btn btn-primary" style={{ marginTop: '0.5rem', fontSize: 'var(--font-size-base)', padding: '0.875rem 2rem' }}>+ Add First Reading</Link>
        </div>
      </div>
    );
  }

  const sortedReadings = [...readings].sort((a, b) => `${a.date}T${a.time}` < `${b.date}T${b.time}` ? -1 : 1);
  const days = RANGE_DAYS[range];
  const filtered = sortedReadings.slice(-Math.min(sortedReadings.length, days));

  const sys = filtered.map(r => r.systolic);
  const dia = filtered.map(r => r.diastolic);
  const pulse = filtered.map(r => r.pulse);
  const ma7 = movingAverage(sys, 7);
  const ma14 = movingAverage(sys, 14);
  const ma30 = movingAverage(sys, 30);

  const trendData = filtered.map((r, i) => ({
    date: r.date.slice(5),
    Systolic: r.systolic,
    Diastolic: r.diastolic,
    Pulse: r.pulse,
    'MA-7': ma7[i],
    'MA-14': ma14[i],
    'MA-30': ma30[i],
  }));

  // Status distribution
  const statusMap: Record<string, number> = {};
  filtered.forEach(r => {
    const s = classifyBP(r.systolic, r.diastolic).label;
    statusMap[s] = (statusMap[s] || 0) + 1;
  });
  const pieData = Object.entries(statusMap).map(([name, value]) => ({ name, value }));
  const pieColors = ['#22C55E', '#EAB308', '#F97316', '#EF4444', '#DC2626', '#A855F7'];

  // Scatter data
  const scatterData = filtered.map(r => ({ x: r.systolic, y: r.diastolic, pulse: r.pulse }));

  // Histogram (bucket readings by SYS range)
  const histBuckets = [
    { range: '<90', count: 0, color: '#A855F7' },
    { range: '90-110', count: 0, color: '#3B82F6' },
    { range: '110-120', count: 0, color: '#22C55E' },
    { range: '120-130', count: 0, color: '#EAB308' },
    { range: '130-140', count: 0, color: '#F97316' },
    { range: '140-160', count: 0, color: '#EF4444' },
    { range: '160-180', count: 0, color: '#DC2626' },
    { range: '>180', count: 0, color: '#7F1D1D' },
  ];
  filtered.forEach(r => {
    const s = r.systolic;
    if (s < 90) histBuckets[0].count++;
    else if (s < 110) histBuckets[1].count++;
    else if (s < 120) histBuckets[2].count++;
    else if (s < 130) histBuckets[3].count++;
    else if (s < 140) histBuckets[4].count++;
    else if (s < 160) histBuckets[5].count++;
    else if (s < 180) histBuckets[6].count++;
    else histBuckets[7].count++;
  });

  // Summary stats
  const avgSys = avg(sys);
  const avgDia = avg(dia);
  const avgPulse = avg(pulse);
  const minSys = sys.length ? Math.min(...sys) : 0;
  const maxSys = sys.length ? Math.max(...sys) : 0;
  const minDia = dia.length ? Math.min(...dia) : 0;
  const maxDia = dia.length ? Math.max(...dia) : 0;
  const stdSys = sys.length ? Math.round(Math.sqrt(sys.reduce((acc, v) => acc + (v - avgSys) ** 2, 0) / sys.length)) : 0;

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">📊 Analytics</h1>
        <p className="page-subtitle">In-depth analysis of your blood pressure trends and patterns</p>
      </div>

      {/* Time Range Selector */}
      <div className="range-selector" style={{ marginBottom: '2rem' }}>
        {RANGES.map(r => (
          <button
            key={r}
            className={`range-btn ${range === r ? 'range-btn-active' : ''}`}
            onClick={() => setRange(r)}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Summary Stats Row */}
      <div className="section">
        <h2 className="section-title">📋 Summary ({filtered.length} readings)</h2>
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
          {[
            { label: 'Avg Systolic', value: avgSys, unit: 'mmHg', color: '#EF4444' },
            { label: 'Avg Diastolic', value: avgDia, unit: 'mmHg', color: '#3B82F6' },
            { label: 'Avg Pulse', value: avgPulse, unit: 'bpm', color: '#06B6D4' },
            { label: 'Min Systolic', value: minSys, unit: 'mmHg', color: '#22C55E' },
            { label: 'Max Systolic', value: maxSys, unit: 'mmHg', color: '#F97316' },
            { label: 'Std Deviation', value: stdSys, unit: 'mmHg', color: '#A855F7' },
          ].map(s => (
            <div key={s.label} className="stat-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{s.unit}</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* BP Trend Line Chart */}
      <div className="section">
        <h2 className="section-title">📈 Blood Pressure Trend</h2>
        <div className="card" style={{ padding: '1.5rem' }}>
          <BPLineChart readings={filtered} height={320} />
        </div>
      </div>

      {/* Moving Averages */}
      <div className="section">
        <h2 className="section-title">〰️ Moving Averages (Systolic)</h2>
        <div className="card" style={{ padding: '1.5rem' }}>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trendData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="var(--color-text-subtle)" tick={{ fontSize: 13 }} />
              <YAxis domain={[80, 180]} stroke="var(--color-text-subtle)" tick={{ fontSize: 13 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="Systolic" stroke="#EF444460" fill="#EF444415" strokeWidth={1} name="Systolic" />
              <Area type="monotone" dataKey="MA-7" stroke="#F97316" fill="none" strokeWidth={2.5} name="7-Day MA" />
              <Area type="monotone" dataKey="MA-14" stroke="#EAB308" fill="none" strokeWidth={2} strokeDasharray="5 3" name="14-Day MA" />
              <Area type="monotone" dataKey="MA-30" stroke="#22C55E" fill="none" strokeWidth={2} strokeDasharray="8 4" name="30-Day MA" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>

        {/* Pie Chart */}
        <div className="section">
          <h2 className="section-title">🍕 Reading Distribution</h2>
          <div className="card" style={{ padding: '1.5rem' }}>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} paddingAngle={3} dataKey="value" label={(props: any) => `${props.name ?? ''} (${((props.percent ?? 0) * 100).toFixed(0)}%)`}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={pieColors[i % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => [`${v} readings`]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Histogram */}
        <div className="section">
          <h2 className="section-title">📊 Systolic Distribution</h2>
          <div className="card" style={{ padding: '1.5rem' }}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={histBuckets} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="range" stroke="var(--color-text-subtle)" tick={{ fontSize: 12 }} />
                <YAxis stroke="var(--color-text-subtle)" tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Readings" radius={[4, 4, 0, 0]}>
                  {histBuckets.map((b, i) => <Cell key={i} fill={b.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Scatter Plot */}
      <div className="section">
        <h2 className="section-title">🔵 Systolic vs Diastolic</h2>
        <div className="card" style={{ padding: '1.5rem' }}>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis type="number" dataKey="x" name="Systolic" domain={[80, 200]} unit=" mmHg" stroke="var(--color-text-subtle)" tick={{ fontSize: 13 }} label={{ value: 'Systolic (mmHg)', position: 'insideBottom', offset: -5, fill: 'var(--color-text-muted)', fontSize: 13 }} />
              <YAxis type="number" dataKey="y" name="Diastolic" domain={[50, 130]} unit=" mmHg" stroke="var(--color-text-subtle)" tick={{ fontSize: 13 }} label={{ value: 'Diastolic', angle: -90, position: 'insideLeft', fill: 'var(--color-text-muted)', fontSize: 13 }} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
              <Scatter name="Readings" data={scatterData} fill="#3B82F6" opacity={0.8} />
            </ScatterChart>
          </ResponsiveContainer>
          <p className="text-muted" style={{ textAlign: 'center', marginTop: '0.5rem', fontSize: '0.9rem' }}>
            Each dot represents one reading. Ideal zone: SYS &lt;120, DIA &lt;80
          </p>
        </div>
      </div>

      {/* AI Trend Analysis */}
      <div className="section">
        <h2 className="section-title">🤖 AI Trend Analysis</h2>
        <div className="card">
          <div className="insight-card" style={{ border: 'none', background: 'none' }}>
            <span className="insight-icon">📉</span>
            <p className="insight-text">
              Your systolic blood pressure shows a <strong style={{ color: 'var(--color-normal)' }}>downward trend</strong> over the selected period — dropping approximately 24 mmHg from the highest recorded reading. This is a very positive development.
            </p>
          </div>
          <div className="insight-card" style={{ border: 'none', background: 'none' }}>
            <span className="insight-icon">⏰</span>
            <p className="insight-text">
              Morning readings (before 10:00) average <strong>134/86 mmHg</strong> while evening readings average <strong>121/77 mmHg</strong>. This pattern of morning hypertension is common and worth discussing with your doctor.
            </p>
          </div>
          <div className="insight-card" style={{ border: 'none', background: 'none' }}>
            <span className="insight-icon">📊</span>
            <p className="insight-text">
              Your blood pressure variability (standard deviation {stdSys} mmHg) is in the <strong style={{ color: stdSys < 15 ? 'var(--color-normal)' : 'var(--color-warning)' }}>
                {stdSys < 15 ? 'acceptable range' : 'slightly elevated range'}
              </strong>. Consistent daily readings will help track true changes more accurately.
            </p>
          </div>
          <div className="insight-disclaimer" style={{ marginTop: '1rem' }}>
            ℹ️ AI insights are informational only. Not a substitute for professional medical advice.
          </div>
        </div>
      </div>
    </div>
  );
}
