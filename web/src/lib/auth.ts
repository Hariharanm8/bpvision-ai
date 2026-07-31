// ── Browser-only auth utilities ────────────────────────────────────────────
// All reads check for window to avoid SSR issues.

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  isAdmin: boolean;
  createdAt: string;
  webAuthnCredIds?: string[];   // base64 credential IDs linked to this account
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
const WEBAUTHN_KEY = 'bp_webauthn_creds'; // { credId: userId }

// ── Base64 helpers ─────────────────────────────────────────────────────────
function bufToB64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}
function b64ToBuf(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
}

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
  const users     = getStoredUsers();
  const normEmail = email.toLowerCase().trim();

  if (!name.trim())                           return { user: null, error: 'Please enter your full name.' };
  if (!normEmail.includes('@'))               return { user: null, error: 'Please enter a valid email address.' };
  if (password.length < 6)                    return { user: null, error: 'Password must be at least 6 characters.' };
  if (users.find(u => u.email === normEmail)) return { user: null, error: 'This email is already registered. Please sign in.' };

  const user: User = {
    id:           Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name:         name.trim(),
    email:        normEmail,
    passwordHash: hashPassword(password),
    isAdmin:      users.length === 0,
    createdAt:    new Date().toISOString(),
    webAuthnCredIds: [],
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

  if (!user)                                        return { user: null, error: 'No account found with this email.' };
  if (user.passwordHash !== hashPassword(password)) return { user: null, error: 'Incorrect password. Please try again.' };

  localStorage.setItem(SESSION_KEY, user.id);
  return { user, error: null };
}

export function authSignOut() {
  if (typeof window !== 'undefined') localStorage.removeItem(SESSION_KEY);
}

export function authDeleteAccount(userId: string) {
  if (typeof window === 'undefined') return;
  const user = getStoredUsers().find(u => u.id === userId);
  if (user?.webAuthnCredIds) {
    // Remove credential mappings
    try {
      const map = JSON.parse(localStorage.getItem(WEBAUTHN_KEY) ?? '{}');
      user.webAuthnCredIds.forEach(cid => delete map[cid]);
      localStorage.setItem(WEBAUTHN_KEY, JSON.stringify(map));
    } catch { /* ignore */ }
  }
  persistUsers(getStoredUsers().filter(u => u.id !== userId));
  localStorage.removeItem(`bp_readings_${userId}`);
  localStorage.removeItem(`bp_meds_${userId}`);
  localStorage.removeItem(SESSION_KEY);
}

// ── WebAuthn (Biometric) ───────────────────────────────────────────────────

export function isBiometricSupported(): boolean {
  return typeof window !== 'undefined' &&
    !!window.PublicKeyCredential &&
    typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function';
}

export async function biometricAvailable(): Promise<boolean> {
  if (!isBiometricSupported()) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch { return false; }
}

/** Register a biometric credential for the given user. Call after sign-in. */
export async function webAuthnRegister(user: User): Promise<{ success: boolean; error: string | null }> {
  if (!isBiometricSupported()) return { success: false, error: 'Biometrics not supported on this device.' };

  const challenge = crypto.getRandomValues(new Uint8Array(32));

  try {
    const credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'BPVision AI', id: window.location.hostname },
        user: {
          id: new TextEncoder().encode(user.id),
          name: user.email,
          displayName: user.name,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7  },  // ES256
          { type: 'public-key', alg: -257 }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform', // fingerprint / face — on-device
          userVerification: 'required',
          requireResidentKey: false,
        },
        timeout: 60000,
        attestation: 'none',
      },
    }) as PublicKeyCredential;

    const credId = bufToB64(credential.rawId);

    // Save credId → userId mapping
    const map = JSON.parse(localStorage.getItem(WEBAUTHN_KEY) ?? '{}');
    map[credId] = user.id;
    localStorage.setItem(WEBAUTHN_KEY, JSON.stringify(map));

    // Attach credId to user record
    const users = getStoredUsers();
    persistUsers(users.map(u =>
      u.id === user.id
        ? { ...u, webAuthnCredIds: [...(u.webAuthnCredIds ?? []), credId] }
        : u
    ));

    return { success: true, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('NotAllowedError') || msg.includes('cancelled')) {
      return { success: false, error: 'Biometric setup was cancelled.' };
    }
    return { success: false, error: 'Could not set up biometrics. Try again.' };
  }
}

/** Verify biometric and sign in the matched user. */
export async function webAuthnSignIn(): Promise<{ user: User | null; error: string | null }> {
  if (!isBiometricSupported()) return { user: null, error: 'Biometrics not supported on this device.' };

  const map: Record<string, string> = JSON.parse(localStorage.getItem(WEBAUTHN_KEY) ?? '{}');
  const credIds = Object.keys(map);

  if (credIds.length === 0) {
    return { user: null, error: 'No biometric credentials registered. Please sign in with your password first.' };
  }

  const challenge = crypto.getRandomValues(new Uint8Array(32));

  try {
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: credIds.map(cid => ({
          type: 'public-key' as const,
          id: b64ToBuf(cid),
          transports: ['internal'] as AuthenticatorTransport[],
        })),
        userVerification: 'required',
        timeout: 60000,
      },
    }) as PublicKeyCredential;

    const usedCredId = bufToB64(assertion.rawId);
    const userId = map[usedCredId];
    if (!userId) return { user: null, error: 'Credential not linked to any account.' };

    const user = getStoredUsers().find(u => u.id === userId) ?? null;
    if (!user) return { user: null, error: 'Account not found. It may have been deleted.' };

    localStorage.setItem(SESSION_KEY, user.id);
    return { user, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('NotAllowedError') || msg.includes('cancelled')) {
      return { user: null, error: 'Biometric verification was cancelled.' };
    }
    return { user: null, error: 'Biometric verification failed. Try your password instead.' };
  }
}

/** Check if any biometric credential is registered on this device. */
export function hasRegisteredBiometrics(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const map = JSON.parse(localStorage.getItem(WEBAUTHN_KEY) ?? '{}');
    return Object.keys(map).length > 0;
  } catch { return false; }
}
