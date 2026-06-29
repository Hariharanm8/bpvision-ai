'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const navItems = [
  { href: '/', icon: '🏠', label: 'Dashboard' },
  { href: '/capture', icon: '📷', label: 'Add Reading' },
  { href: '/analytics', icon: '📊', label: 'Analytics' },
  { href: '/history', icon: '📋', label: 'History' },
  { href: '/medications', icon: '💊', label: 'Medications' },
  { href: '/lifestyle', icon: '🏃', label: 'Lifestyle' },
  { href: '/chat', icon: '🤖', label: 'AI Chat' },
  { href: '/reports', icon: '📄', label: 'Reports' },
  { href: '/emergency', icon: '🚨', label: 'Emergency' },
  { href: '/settings', icon: '⚙️', label: 'Settings' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <span className="sidebar-logo-icon animate-heartbeat">❤️</span>
          {!collapsed && <span className="sidebar-logo-text">BPVision <span className="gradient-text">AI</span></span>}
        </div>
        <button className="sidebar-toggle" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar">
          {collapsed ? '→' : '←'}
        </button>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''} ${item.href === '/emergency' ? 'sidebar-link-emergency' : ''}`}
              title={collapsed ? item.label : undefined}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              {!collapsed && <span className="sidebar-link-label">{item.label}</span>}
              {!collapsed && isActive && <span className="sidebar-link-dot" />}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        {!collapsed && (
          <div className="sidebar-disclaimer">
            <p>ℹ️ AI insights are informational only. Not medical advice.</p>
          </div>
        )}
      </div>
    </aside>
  );
}
