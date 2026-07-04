'use client';
import {
  createContext, useContext, useState, useEffect,
  useCallback, ReactNode,
} from 'react';
import {
  User, getSessionUser, getStoredUsers,
  authSignIn, authSignUp, authSignOut, authDeleteAccount,
} from '@/lib/auth';
import {
  Reading, Medication,
  loadReadings, storeAddReading, storeDeleteReading, storeDeleteAllReadings,
  loadAllUsersReadings, loadMedications, persistMedications,
} from '@/lib/store';

// ── Types ────────────────────────────────────────────────────────────────────
interface AdminUserRow {
  userId:   string;
  userName: string;
  email:    string;
  isAdmin:  boolean;
  count:    number;
  readings: Reading[];
}

interface AppContextValue {
  // ── Auth
  user:          User | null;
  isLoading:     boolean;
  signIn:        (email: string, password: string) => Promise<{ error: string | null }>;
  signUp:        (name: string, email: string, password: string) => Promise<{ error: string | null }>;
  signOut:       () => void;
  deleteAccount: () => void;

  // ── Readings (current user)
  readings:          Reading[];
  addReading:        (r: Omit<Reading, 'id' | 'createdAt'>) => void;
  deleteReading:     (id: string) => void;
  deleteAllReadings: () => void;

  // ── Medications (current user)
  medications:    Medication[];
  setMedications: (meds: Medication[]) => void;

  // ── Admin
  adminRows: AdminUserRow[];
  refreshAdmin: () => void;
}

// ── Context ──────────────────────────────────────────────────────────────────
const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user,        setUser]        = useState<User | null>(null);
  const [isLoading,   setIsLoading]   = useState(true);
  const [readings,    setReadings]    = useState<Reading[]>([]);
  const [medications, setMedsState]   = useState<Medication[]>([]);
  const [adminRows,   setAdminRows]   = useState<AdminUserRow[]>([]);

  // Helper: build admin rows
  const buildAdminRows = useCallback((): AdminUserRow[] => {
    const users    = getStoredUsers();
    const allData  = loadAllUsersReadings();
    return users.map(u => {
      const entry = allData.find(d => d.userId === u.id);
      return {
        userId:   u.id,
        userName: u.name,
        email:    u.email,
        isAdmin:  u.isAdmin,
        count:    entry?.readings.length ?? 0,
        readings: entry?.readings ?? [],
      };
    });
  }, []);

  // Bootstrap on mount
  useEffect(() => {
    const u = getSessionUser();
    if (u) {
      setUser(u);
      setReadings(loadReadings(u.id));
      setMedsState(loadMedications(u.id));
      if (u.isAdmin) setAdminRows(buildAdminRows());
    }
    setIsLoading(false);
  }, [buildAdminRows]);

  const refreshAdmin = useCallback(() => {
    if (user?.isAdmin) setAdminRows(buildAdminRows());
  }, [user, buildAdminRows]);

  // ── Auth actions ──────────────────────────────────────────────────────────
  const signIn = useCallback(async (email: string, password: string) => {
    const { user: u, error } = authSignIn(email, password);
    if (u) {
      setUser(u);
      setReadings(loadReadings(u.id));
      setMedsState(loadMedications(u.id));
      if (u.isAdmin) setAdminRows(buildAdminRows());
    }
    return { error };
  }, [buildAdminRows]);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const { user: u, error } = authSignUp(name, email, password);
    if (u) {
      setUser(u);
      setReadings([]);
      setMedsState([]);
      if (u.isAdmin) setAdminRows(buildAdminRows());
    }
    return { error };
  }, [buildAdminRows]);

  const signOut = useCallback(() => {
    authSignOut();
    setUser(null);
    setReadings([]);
    setMedsState([]);
    setAdminRows([]);
  }, []);

  const deleteAccount = useCallback(() => {
    if (!user) return;
    authDeleteAccount(user.id);
    setUser(null);
    setReadings([]);
    setMedsState([]);
    setAdminRows([]);
  }, [user]);

  // ── Reading actions ───────────────────────────────────────────────────────
  const addReading = useCallback((r: Omit<Reading, 'id' | 'createdAt'>) => {
    if (!user) return;
    const newR = storeAddReading(user.id, r);
    setReadings(prev => [...prev, newR]);
  }, [user]);

  const deleteReading = useCallback((id: string) => {
    if (!user) return;
    storeDeleteReading(user.id, id);
    setReadings(prev => prev.filter(r => r.id !== id));
  }, [user]);

  const deleteAllReadings = useCallback(() => {
    if (!user) return;
    storeDeleteAllReadings(user.id);
    setReadings([]);
  }, [user]);

  // ── Medication actions ────────────────────────────────────────────────────
  const setMedications = useCallback((meds: Medication[]) => {
    if (!user) return;
    persistMedications(user.id, meds);
    setMedsState(meds);
  }, [user]);

  return (
    <AppContext.Provider value={{
      user, isLoading,
      signIn, signUp, signOut, deleteAccount,
      readings, addReading, deleteReading, deleteAllReadings,
      medications, setMedications,
      adminRows, refreshAdmin,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
