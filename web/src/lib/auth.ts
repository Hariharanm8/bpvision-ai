// ── Browser-only auth utilities ────────────────────────────────────────────
// All reads check for window to avoid SSR issues.

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  isAdmin: boolean;
  createdAt: string;
}

// djb2-inspired hash — deterministic, not cryptographic (demo app)
function hashPassword(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h).toString(36);
}

const USERS_KEY   = 'bp_users';
const SESSION_KEY = 'bp_session';

export function getStoredUsers(): User[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]'); }
  catch { return []; }
}

function persistUsers(users: User[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getSessionUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    return getStoredUsers().find(u => u.id === id) ?? null;
  } catch { return null; }
}

export function authSignUp(
  name: string, email: string, password: string
): { user: User | null; error: string | null } {
  const users   = getStoredUsers();
  const normEmail = email.toLowerCase().trim();

  if (!name.trim())                              return { user: null, error: 'Please enter your full name.' };
  if (!normEmail.includes('@'))                  return { user: null, error: 'Please enter a valid email address.' };
  if (password.length < 6)                       return { user: null, error: 'Password must be at least 6 characters.' };
  if (users.find(u => u.email === normEmail))    return { user: null, error: 'This email is already registered. Please sign in.' };

  const user: User = {
    id:           Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name:         name.trim(),
    email:        normEmail,
    passwordHash: hashPassword(password),
    isAdmin:      users.length === 0,   // first registered account becomes admin
    createdAt:    new Date().toISOString(),
  };

  persistUsers([...users, user]);
  localStorage.setItem(SESSION_KEY, user.id);
  return { user, error: null };
}

export function authSignIn(
  email: string, password: string
): { user: User | null; error: string | null } {
  const users = getStoredUsers();
  const user  = users.find(u => u.email === email.toLowerCase().trim());

  if (!user)                                         return { user: null, error: 'No account found with this email.' };
  if (user.passwordHash !== hashPassword(password))  return { user: null, error: 'Incorrect password. Please try again.' };

  localStorage.setItem(SESSION_KEY, user.id);
  return { user, error: null };
}

export function authSignOut() {
  if (typeof window !== 'undefined') localStorage.removeItem(SESSION_KEY);
}

export function authDeleteAccount(userId: string) {
  if (typeof window === 'undefined') return;
  persistUsers(getStoredUsers().filter(u => u.id !== userId));
  localStorage.removeItem(`bp_readings_${userId}`);
  localStorage.removeItem(`bp_meds_${userId}`);
  localStorage.removeItem(SESSION_KEY);
}
