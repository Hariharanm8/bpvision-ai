'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { classifyBP, calculateHealthScore } from '@/lib/bpUtils';
import { readings } from '@/lib/demoData';

export default function Header() {
  const last = readings[readings.length - 1];
  const cls = last ? classifyBP(last.systolic, last.diastolic) : null;
  const score = calculateHealthScore(readings);

  // ── Date / greeting rendered only on the client to avoid hydration mismatch
  const [greeting, setGreeting] = useState('Good day');
  const [dateLabel, setDateLabel] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
    setDateLabel(
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    );
  }, []);

  return (
    <header className="dashboard-header">
      <div className="header-left">
        <div className="header-greeting">
          <span>{greeting}! 👋</span>
          {dateLabel && (
            <span className="header-date">{dateLabel}</span>
          )}
        </div>
      </div>

      <div className="header-right">
        {last && cls && (
          <div className="header-last-reading" style={{ borderColor: cls.color }}>
            <span style={{ color: cls.color, fontWeight: 700 }}>
              {last.systolic}/{last.diastolic}
            </span>
            <span className="text-muted" style={{ fontSize: '0.85rem' }}>
              mmHg · {cls.shortLabel}
            </span>
          </div>
        )}

        <div className="header-score-chip">
          <span className="header-score-label">Health Score</span>
          <span
            className="header-score-value"
            style={{
              color:
                score >= 80 ? '#22C55E' : score >= 60 ? '#EAB308' : '#EF4444',
            }}
          >
            {score}
          </span>
        </div>

        <Link
          href="/emergency"
          className="header-emergency-btn"
          title="Emergency Guide"
        >
          🚨
        </Link>

        <div className="header-avatar">JD</div>
      </div>
    </header>
  );
}
