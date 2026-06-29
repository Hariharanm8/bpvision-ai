'use client';
import { useState } from 'react';
import { readings } from '@/lib/demoData';
import { classifyBP, formatReadingDate, getBPCategoryClass } from '@/lib/bpUtils';

export default function HistoryPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const statuses = ['ALL', 'Normal', 'Elevated', 'Stage 1', 'Stage 2', 'Crisis', 'Low BP'];

  const filtered = [...readings]
    .reverse()
    .filter(r => {
      const cls = classifyBP(r.systolic, r.diastolic);
      if (filter !== 'ALL' && !cls.shortLabel.toLowerCase().includes(filter.toLowerCase())) return false;
      if (search) {
        const q = search.toLowerCase();
        return r.date.includes(q) || r.notes.toLowerCase().includes(q) || String(r.systolic).includes(q) || String(r.diastolic).includes(q);
      }
      return true;
    });

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="page-content animate-fade-in-up">
      <div className="page-header">
        <h1 className="page-title">📋 Reading History</h1>
        <p className="page-subtitle">{readings.length} total readings · Showing {filtered.length} results</p>
      </div>

      {/* Search & Filter */}
      <div className="flex gap-4" style={{ marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <input
          type="text"
          className="form-input"
          placeholder="🔍 Search by date, value, or notes..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          style={{ flex: 1, minWidth: '240px' }}
        />
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          {statuses.map(s => (
            <button
              key={s}
              className={`badge ${filter === s ? 'badge-normal' : ''}`}
              onClick={() => { setFilter(s); setPage(1); }}
              style={{ cursor: 'pointer', padding: '0.4rem 0.9rem', fontSize: '0.9rem', border: '1px solid var(--color-border)' }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ overflow: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Date</th>
              <th>Time</th>
              <th>Systolic</th>
              <th>Diastolic</th>
              <th>Pulse</th>
              <th>Status</th>
              <th>Source</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '3rem' }}>No readings found</td></tr>
            ) : paged.map((r, i) => {
              const cls = classifyBP(r.systolic, r.diastolic);
              return (
                <tr key={r.id}>
                  <td className="text-muted">{(page - 1) * PER_PAGE + i + 1}</td>
                  <td>{formatReadingDate(r.date)}</td>
                  <td className="text-muted">{r.time}</td>
                  <td><strong style={{ color: '#EF4444', fontSize: 'var(--font-size-lg)' }}>{r.systolic}</strong> <span className="text-muted">mmHg</span></td>
                  <td><strong style={{ color: '#3B82F6', fontSize: 'var(--font-size-lg)' }}>{r.diastolic}</strong> <span className="text-muted">mmHg</span></td>
                  <td>♥ {r.pulse}</td>
                  <td><span className={`badge ${getBPCategoryClass(cls.category)}`}>{cls.shortLabel}</span></td>
                  <td className="text-muted">{r.source === 'ocr' ? '📷' : '✏️'} {r.source}</td>
                  <td className="text-muted" style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.notes || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3" style={{ marginTop: '1.5rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
          <span className="text-muted">Page {page} of {totalPages}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next →</button>
        </div>
      )}
    </div>
  );
}
