'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

const navItems = [
  { href: '/',            icon: '🏠', label: 'Dashboard' },
  { href: '/capture',     icon: '📷', label: 'Add Reading' },
  { href: '/analytics',  icon: '📊', label: 'Analytics' },
  { href: '/history',    icon: '📋', label: 'History' },
  { href: '/medications',icon: '💊', label: 'Medications' },
  { href: '/lifestyle',  icon: '🏃', label: 'Lifestyle' },
  { href: '/chat',       icon: '🤖', label: 'AI Chat' },
  { href: '/reports',    icon: '📄', label: 'Reports' },
  { href: '/emergency',  icon: '🚨', label: 'Emergency' },
  { href: '/settings',   icon: '⚙️', label: 'Settings' },
];

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: Props) {
  const pathname = usePathname();

  const inner = (
    <aside
      className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}`}
      aria-label="Navigation"
    >
      {/* ── Header / Logo ──────────────────────────────────────── */}
      <div className="sidebar__header">
        <div className="sidebar__logo">
          <span className="sidebar__logo-icon animate-heartbeat">❤️</span>
          <span className="sidebar__logo-text">
            BPVision <span className="gradient-text">AI</span>
          </span>
        </div>

        {/* Desktop collapse toggle */}
        <button
          className="sidebar__toggle"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          <svg
            width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2.2"
            strokeLinecap="round" strokeLinejoin="round"
            style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s ease' }}
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        {/* Mobile close X */}
        <button
          className="sidebar__mobile-close"
          onClick={onMobileClose}
          aria-label="Close menu"
        >✕</button>
      </div>

      {/* ── Nav ────────────────────────────────────────────────── */}
      <nav className="sidebar__nav">
        {navItems.map((item) => {
          const isActive    = pathname === item.href;
          const isEmergency = item.href === '/emergency';
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onMobileClose}
              className={[
                'sidebar__link',
                isActive    ? 'sidebar__link--active'    : '',
                isEmergency ? 'sidebar__link--emergency' : '',
              ].join(' ')}
              title={collapsed ? item.label : undefined}
            >
              <span className="sidebar__icon">{item.icon}</span>
              <span className="sidebar__label">{item.label}</span>
              {isActive && <span className="sidebar__dot" />}
            </Link>
          );
        })}
      </nav>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <div className="sidebar__footer">
        <p className="sidebar__disclaimer">
          ℹ️ AI insights are informational only. Not medical advice.
        </p>
      </div>
    </aside>
  );

  return (
    <>
      {/* Mobile overlay backdrop */}
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* Mobile drawer wrapper */}
      <div className={`sidebar-mobile-drawer${mobileOpen ? ' sidebar-mobile-drawer--open' : ''}`}>
        {inner}
      </div>

      {/* Desktop sidebar (always in flow) */}
      <div className="sidebar-desktop">
        {inner}
      </div>
    </>
  );
}
