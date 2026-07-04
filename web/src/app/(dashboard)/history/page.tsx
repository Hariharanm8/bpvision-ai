'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { classifyBP, getBPCategoryColor } from '@/lib/bpUtils';

export default function HistoryPage() {
  const { readings, deleteReading } = useApp();
  const [search,    setSearch]    = useState('');
  const [filter,    setFilter]    = useState('All');
  const [sortDesc,  setSortDesc]  = useState(true);
  const [toDelete,  setToDelete]  = useState<string | null>(null);

  const sorted = [...readings].sort((a, b) => {
    const da = `${a.date}T${a.time}`;
    const db = `${b.date}T${b.time}`;
    return sortDesc ? db.localeCompare(da) : da.localeCompare(db);
  });

  const filtered = sorted.filter(r => {
    const cls = classifyBP(r.systolic, r.diastolic).label;
    const matchFilter = filter === 'All' || cls === filter;
    const matchSearch = !search ||
      r.date.includes(search) ||
      `${r.systolic}/${r.diastolic}`.includes(search) ||
      (r.notes ?? '').toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const categories = ['All', 'Normal', 'Elevated', 'High (Stage 1)', 'High (Stage 2)', 'Hypertensive Crisis'];

  if (readings.length === 0) {
    return (
      <div className="page-content animate-fade-in-up">
        <div className="page-header">
          <h1 className="page-title">📋 History</h1>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <h2>No readings yet</h2>
          <p>Your reading history will appear here once you start adding blood pressure readings.</p>
          <Link href="/capture" className="btn btn-primary" style={{ marginTop: '0.5rem', fontSize: 'var(--font-size-base)', padding: '0.875rem 2rem' }}>
            + Add First Reading
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">📋 History</h1>
        <p className="page-subtitle">{readings.length} readings total. Showing {filtered.length}.</p>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem', alignItems: 'center' }}>
        <input
          id="history-search"
          className="form-input"
          type="text"
          placeholder="Search date, value or notes…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 260, flex: '1 1 200px' }}
        />
        <div className="tab-bar" style={{ flexWrap: 'wrap' }}>
          {categories.map(c => (
            <button key={c} className={`tab-btn ${filter === c ? 'tab-btn-active' : ''}`} onClick={() => setFilter(c)}
              style={{ fontSize: '0.78rem', padding: '0.4rem 0.75rem' }}>
              {c === 'All' ? 'All' : c}
            </button>
          ))}
        </div>
        <button
          className="btn btn-secondary"
          style={{ padding: '0.5rem 1rem', fontSize: 'var(--font-size-sm)' }}
          onClick={() => setSortDesc(v => !v)}
        >
          {sortDesc ? '↓ Newest First' : '↑ Oldest First'}
        </button>
        <Link href="/capture" className="btn btn-primary" style={{ fontSize: 'var(--font-size-sm)', padding: '0.5rem 1rem' }}>
          + Add Reading
        </Link>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
          No readings match your search or filter.
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Systolic</th>
                  <th>Diastolic</th>
                  <th>Pulse</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => {
                  const cls   = classifyBP(r.systolic, r.diastolic);
                  const color = getBPCategoryColor(cls.label);
                  return (
                    <tr key={r.id}>
                      <td style={{ color: 'var(--color-text-muted)' }}>{r.date}</td>
                      <td style={{ color: 'var(--color-text-muted)' }}>{r.time}</td>
                      <td style={{ fontWeight: 800, color: '#EF4444' }}>{r.systolic}</td>
                      <td style={{ fontWeight: 800, color: '#3B82F6' }}>{r.diastolic}</td>
                      <td style={{ color: '#06B6D4' }}>{r.pulse}</td>
                      <td>
                        <span className="badge" style={{
                          background: `${color}20`, color, border: `1px solid ${color}40`, fontSize: '0.75rem',
                        }}>
                          {cls.label}
                        </span>
                      </td>
                      <td style={{ color: 'var(--color-text-muted)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.notes || '—'}
                      </td>
                      <td>
                        <button
                          onClick={() => setToDelete(r.id)}
                          title="Delete reading"
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            color: 'var(--color-text-subtle)', fontSize: '1rem', padding: '0.25rem 0.5rem',
                            borderRadius: 'var(--radius-sm)', transition: 'color 150ms ease',
                          }}
                          onMouseEnter={e => (e.currentTarget.style.color = '#EF4444')}
                          onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-text-subtle)')}
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete single reading modal */}
      {toDelete && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          backdropFilter: 'blur(4px)',
        }}>
          <div style={{
            background: 'var(--color-card)', border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)', padding: '2rem', maxWidth: 380, width: '100%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          }}>
            <h3 style={{ margin: '0 0 0.75rem', textAlign: 'center' }}>🗑️ Delete Reading?</h3>
            <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', marginBottom: '1.5rem', fontSize: 'var(--font-size-sm)' }}>
              This reading will be permanently removed.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setToDelete(null)}>Cancel</button>
              <button
                className="btn"
                style={{ flex: 1, background: '#DC2626', color: '#fff' }}
                onClick={() => { deleteReading(toDelete); setToDelete(null); }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
