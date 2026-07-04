'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AppProvider, useApp } from '@/context/AppContext';
import Sidebar from '@/components/layout/Sidebar';
import Header  from '@/components/layout/Header';

// ── Auth Gate: redirects to /login if no session ─────────────────────────────
function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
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

  if (!user) return null; // router.replace is in flight

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <Header />
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}

// ── Root layout: wraps everything in AppProvider ──────────────────────────────
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <AuthGate>{children}</AuthGate>
    </AppProvider>
  );
}
