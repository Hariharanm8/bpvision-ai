// ── Per-user data store backed by localStorage ─────────────────────────────

export type ReadingSource = 'manual' | 'ocr' | 'device';

export interface Reading {
  id: string;
  date: string;        // YYYY-MM-DD
  time: string;        // HH:MM
  systolic: number;
  diastolic: number;
  pulse: number;
  source: ReadingSource;
  notes: string;
  createdAt: string;   // ISO
}

export interface Medication {
  id: string;
  name: string;
  dose: string;
  schedule: string;    // e.g. "08:00"
  active: boolean;
}

// ── Keys ────────────────────────────────────────────────────────────────────
const readingsKey  = (uid: string) => `bp_readings_${uid}`;
const medsKey      = (uid: string) => `bp_meds_${uid}`;

// ── Readings ────────────────────────────────────────────────────────────────
export function loadReadings(userId: string): Reading[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(readingsKey(userId)) ?? '[]'); }
  catch { return []; }
}

export function persistReadings(userId: string, readings: Reading[]) {
  localStorage.setItem(readingsKey(userId), JSON.stringify(readings));
}

export function storeAddReading(
  userId: string,
  r: Omit<Reading, 'id' | 'createdAt'>
): Reading {
  const existing = loadReadings(userId);
  const newR: Reading = { ...r, id: Date.now().toString(36), createdAt: new Date().toISOString() };
  persistReadings(userId, [...existing, newR]);
  return newR;
}

export function storeDeleteReading(userId: string, id: string) {
  persistReadings(userId, loadReadings(userId).filter(r => r.id !== id));
}

export function storeDeleteAllReadings(userId: string) {
  persistReadings(userId, []);
}

// Admin: aggregate all users' readings
export function loadAllUsersReadings(): Array<{ userId: string; readings: Reading[] }> {
  if (typeof window === 'undefined') return [];
  return Object.keys(localStorage)
    .filter(k => k.startsWith('bp_readings_'))
    .map(k => ({
      userId:   k.replace('bp_readings_', ''),
      readings: (() => { try { return JSON.parse(localStorage.getItem(k) ?? '[]'); } catch { return []; } })(),
    }));
}

// ── Medications ──────────────────────────────────────────────────────────────
export function loadMedications(userId: string): Medication[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(medsKey(userId)) ?? '[]'); }
  catch { return []; }
}

export function persistMedications(userId: string, meds: Medication[]) {
  localStorage.setItem(medsKey(userId), JSON.stringify(meds));
}
