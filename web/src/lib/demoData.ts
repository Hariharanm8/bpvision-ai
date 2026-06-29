import { calculateHealthScore, classifyBP } from "./bpUtils";

export type Reading = {
  id: number;
  date: string;
  time: string;
  systolic: number;
  diastolic: number;
  pulse: number;
  source: "manual" | "ocr" | "device";
  notes: string;
};

// ── Seeded (deterministic) pseudo-random number generator ──────────────────
// Uses a simple mulberry32 algorithm so the output is identical on server and
// client, eliminating the React hydration mismatch caused by Math.random().
function createSeededRng(seed: number) {
  let s = seed;
  return function (): number {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Generate 90 days of realistic BP readings ──────────────────────────────
function generateReadings(): Reading[] {
  const rng = createSeededRng(42); // fixed seed → same output every time
  const data: Reading[] = [];
  const startDate = new Date("2026-04-01");
  let id = 1;

  const times = ["07:15", "08:00", "08:45", "19:00", "20:00", "21:30"];
  const sources: Array<"manual" | "ocr" | "device"> = [
    "manual", "ocr", "manual", "manual", "ocr", "manual",
  ];
  const notes = [
    "Morning reading",
    "After medication",
    "Before breakfast",
    "Evening reading",
    "Post exercise",
    "Before bedtime",
    "After walk",
    "Good sleep last night",
    "",
    "Feeling well",
    "After meal",
    "Stressed at work",
    "Relaxed",
    "Before doctor visit",
  ];

  for (let day = 0; day < 90; day++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + day);
    const dateStr = date.toISOString().slice(0, 10);

    // Each day has 1–2 readings
    const dailyCount = rng() < 0.4 ? 2 : 1;

    for (let r = 0; r < dailyCount; r++) {
      // Declining trend: systolic ~148 → ~118 over 90 days
      const progress = day / 90;
      const baseSys = Math.round(148 - progress * 30 + (rng() - 0.5) * 16);
      const baseDia = Math.round(94 - progress * 18 + (rng() - 0.5) * 10);
      const pulse = Math.round(72 + (rng() - 0.5) * 20);

      // Morning slots for first reading, evening slots for second
      const timeIdx =
        r === 0
          ? Math.floor(rng() * 3)
          : 3 + Math.floor(rng() * 3);

      data.push({
        id: id++,
        date: dateStr,
        time: times[timeIdx],
        systolic: Math.max(85, Math.min(185, baseSys)),
        diastolic: Math.max(55, Math.min(120, baseDia)),
        pulse: Math.max(50, Math.min(120, pulse)),
        source: sources[Math.floor(rng() * sources.length)],
        notes: notes[Math.floor(rng() * notes.length)],
      });
    }
  }

  return data;
}

// ── Exports ────────────────────────────────────────────────────────────────
export const readings: Reading[] = generateReadings();

export const chartData = readings.map((reading) => ({
  date: reading.date.slice(5),
  systolic: reading.systolic,
  diastolic: reading.diastolic,
  pulse: reading.pulse,
  status: classifyBP(reading.systolic, reading.diastolic).shortLabel,
}));

export const medications = [
  { id: 1, name: "Lisinopril",  dose: "10 mg", schedule: "08:00", adherence: 92, nextDose: "Tomorrow 08:00" },
  { id: 2, name: "Amlodipine",  dose: "5 mg",  schedule: "20:00", adherence: 96, nextDose: "Today 20:00"    },
];

export const lifestyleEntries = [
  { day: "Jun 21", sleep: 6.5, stress: 6, steps: 6200, sodium: 2100, exercise: 25 },
  { day: "Jun 22", sleep: 7.2, stress: 4, steps: 8100, sodium: 1800, exercise: 35 },
  { day: "Jun 23", sleep: 7.5, stress: 4, steps: 7600, sodium: 1700, exercise: 30 },
  { day: "Jun 24", sleep: 5.8, stress: 7, steps: 5400, sodium: 2400, exercise: 15 },
  { day: "Jun 25", sleep: 7.8, stress: 3, steps: 9300, sodium: 1600, exercise: 40 },
  { day: "Jun 26", sleep: 7.1, stress: 4, steps: 7000, sodium: 1750, exercise: 25 },
];

export const reportRows = [
  { id: 101, name: "Doctor summary",              range: "Last 90 days", format: "PDF",  status: "Ready"  },
  { id: 102, name: "Medication adherence",        range: "Last 30 days", format: "XLSX", status: "Ready"  },
  { id: 103, name: "Lifestyle correlation export",range: "Last 30 days", format: "CSV",  status: "Queued" },
];

export const alerts = [
  "Average systolic is down 14 mmHg over two weeks.",
  "One Stage 2 reading remains in the last 14 days.",
  "Medication adherence is above 90%.",
];

export const healthScore = calculateHealthScore(readings);

export function average(values: number[]): number {
  if (!values || values.length === 0) return 0;
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

export function latestReading() {
  return readings[readings.length - 1];
}

export function statusCounts() {
  return readings.reduce<Record<string, number>>((acc, r) => {
    const key = classifyBP(r.systolic, r.diastolic).shortLabel;
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
}
