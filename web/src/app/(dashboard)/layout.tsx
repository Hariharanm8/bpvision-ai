'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppProvider, useApp } from '@/context/AppContext';
import Sidebar from '@/components/layout/Sidebar';
import Header  from '@/components/layout/Header';

// ── Auth Gate ─────────────────────────────────────────────────────────────────
function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useApp();
  const router = useRouter();

  // Sidebar state — shared between Sidebar and layout so main shifts correctly
  const [collapsed,   setCollapsed]   = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login');
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--color-bg)', flexDirection: 'column', gap: '1rem',
      }}>
        <div style={{ fontSize: '3rem', animation: 'pulse 1.5s ease-in-out infinite' }}>❤️</div>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--font-size-base)' }}>Loading BPVision AI…</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="app-shell">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(v => !v)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      {/* Main area shifts right on desktop based on sidebar width */}
      <div
        className="main-area"
        style={{
          marginLeft: collapsed
            ? 'var(--sidebar-collapsed)'
            : 'var(--sidebar-width)',
        }}
      >
        <Header onMobileMenuToggle={() => setMobileOpen(v => !v)} />
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}

// ── Root layout ───────────────────────────────────────────────────────────────
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <AuthGate>{children}</AuthGate>
    </AppProvider>
  );
}
