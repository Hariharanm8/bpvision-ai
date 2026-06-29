'use client';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import type { Reading } from '@/lib/demoData';

interface Props {
  readings: Reading[];
  height?: number;
  showPulse?: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'var(--color-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        padding: '0.75rem 1rem',
        fontSize: '0.9rem',
      }}>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '0.4rem' }}>{label}</p>
        {payload.map((p: any) => (
          <p key={p.dataKey} style={{ color: p.color, fontWeight: 600 }}>
            {p.name}: <strong>{p.value}</strong> {p.dataKey !== 'pulse' ? 'mmHg' : 'bpm'}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function BPLineChart({ readings, height = 320, showPulse = true }: Props) {
  const data = readings.map(r => ({
    date: r.date.slice(5),
    Systolic: r.systolic,
    Diastolic: r.diastolic,
    Pulse: r.pulse,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis dataKey="date" stroke="var(--color-text-subtle)" tick={{ fontSize: 13 }} />
        <YAxis domain={[50, 200]} stroke="var(--color-text-subtle)" tick={{ fontSize: 13 }} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: '14px', paddingTop: '12px' }} />

        {/* Reference bands */}
        <ReferenceLine y={120} stroke="rgba(34,197,94,0.4)" strokeDasharray="4 4" label={{ value: 'Normal', fill: '#22C55E', fontSize: 11 }} />
        <ReferenceLine y={130} stroke="rgba(249,115,22,0.4)" strokeDasharray="4 4" label={{ value: 'Stage 1', fill: '#F97316', fontSize: 11 }} />
        <ReferenceLine y={140} stroke="rgba(239,68,68,0.4)" strokeDasharray="4 4" label={{ value: 'Stage 2', fill: '#EF4444', fontSize: 11 }} />
        <ReferenceLine y={180} stroke="rgba(220,38,38,0.5)" strokeDasharray="4 4" label={{ value: 'Crisis', fill: '#DC2626', fontSize: 11 }} />

        <Line type="monotone" dataKey="Systolic" stroke="#EF4444" strokeWidth={2.5} dot={{ r: 4, fill: '#EF4444' }} activeDot={{ r: 7 }} />
        <Line type="monotone" dataKey="Diastolic" stroke="#3B82F6" strokeWidth={2.5} dot={{ r: 4, fill: '#3B82F6' }} activeDot={{ r: 7 }} />
        {showPulse && (
          <Line type="monotone" dataKey="Pulse" stroke="#06B6D4" strokeWidth={2} strokeDasharray="5 3" dot={{ r: 3 }} activeDot={{ r: 6 }} />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
}
