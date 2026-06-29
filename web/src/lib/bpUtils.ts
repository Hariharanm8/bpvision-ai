// BP Classification utilities
export type BPCategory = 'hypotension' | 'normal' | 'elevated' | 'stage1' | 'stage2' | 'crisis';

export interface BPClassification {
  category: BPCategory;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
  advice: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
}

export function classifyBP(systolic: number, diastolic: number): BPClassification {
  // Crisis / Hypertensive Emergency
  if (systolic >= 180 || diastolic >= 120) {
    return {
      category: 'crisis',
      label: 'Hypertensive Crisis',
      shortLabel: 'Crisis',
      color: '#DC2626',
      bgColor: 'rgba(220,38,38,0.15)',
      borderColor: 'rgba(220,38,38,0.4)',
      description: 'Dangerously high blood pressure requiring immediate medical attention.',
      advice: 'Call 911 or go to emergency room immediately. Do not wait.',
      urgency: 'critical',
    };
  }
  // Stage 2 Hypertension
  if (systolic >= 140 || diastolic >= 90) {
    return {
      category: 'stage2',
      label: 'Stage 2 Hypertension',
      shortLabel: 'Stage 2',
      color: '#EF4444',
      bgColor: 'rgba(239,68,68,0.12)',
      borderColor: 'rgba(239,68,68,0.3)',
      description: 'High blood pressure. Lifestyle changes and medication likely needed.',
      advice: 'Schedule an appointment with your doctor as soon as possible.',
      urgency: 'high',
    };
  }
  // Stage 1 Hypertension
  if (systolic >= 130 || diastolic >= 80) {
    return {
      category: 'stage1',
      label: 'Stage 1 Hypertension',
      shortLabel: 'Stage 1',
      color: '#F97316',
      bgColor: 'rgba(249,115,22,0.12)',
      borderColor: 'rgba(249,115,22,0.3)',
      description: 'Elevated blood pressure in the hypertension range.',
      advice: 'Discuss with your doctor. Focus on lifestyle changes.',
      urgency: 'medium',
    };
  }
  // Elevated
  if (systolic >= 120 && systolic <= 129 && diastolic < 80) {
    return {
      category: 'elevated',
      label: 'Elevated',
      shortLabel: 'Elevated',
      color: '#EAB308',
      bgColor: 'rgba(234,179,8,0.12)',
      borderColor: 'rgba(234,179,8,0.3)',
      description: 'Blood pressure slightly above normal. Monitor closely.',
      advice: 'Adopt heart-healthy habits. Reduce sodium and increase exercise.',
      urgency: 'low',
    };
  }
  // Hypotension
  if (systolic < 90 || diastolic < 60) {
    return {
      category: 'hypotension',
      label: 'Low Blood Pressure',
      shortLabel: 'Low BP',
      color: '#A855F7',
      bgColor: 'rgba(168,85,247,0.12)',
      borderColor: 'rgba(168,85,247,0.3)',
      description: 'Blood pressure below normal range.',
      advice: 'Stay hydrated. Rise slowly from sitting/lying. Consult doctor if symptomatic.',
      urgency: 'medium',
    };
  }
  // Normal
  return {
    category: 'normal',
    label: 'Normal',
    shortLabel: 'Normal',
    color: '#22C55E',
    bgColor: 'rgba(34,197,94,0.12)',
    borderColor: 'rgba(34,197,94,0.3)',
    description: 'Blood pressure is in the healthy range. Keep it up!',
    advice: 'Maintain your healthy lifestyle. Continue regular monitoring.',
    urgency: 'low',
  };
}

export function getBPCategoryColor(category: BPCategory): string {
  const colors: Record<BPCategory, string> = {
    normal: '#22C55E',
    elevated: '#EAB308',
    stage1: '#F97316',
    stage2: '#EF4444',
    crisis: '#DC2626',
    hypotension: '#A855F7',
  };
  return colors[category];
}

export function getBPCategoryClass(category: BPCategory): string {
  const classes: Record<BPCategory, string> = {
    normal: 'badge-normal',
    elevated: 'badge-elevated',
    stage1: 'badge-stage1',
    stage2: 'badge-stage2',
    crisis: 'badge-crisis',
    hypotension: 'badge-hypotension',
  };
  return classes[category];
}

// Health Score Calculation (0-100)
export function calculateHealthScore(readings: Array<{ systolic: number; diastolic: number; pulse: number }>): number {
  if (!readings || readings.length === 0) return 0;

  const recent = readings.slice(-30); // last 30 readings
  let totalScore = 0;

  for (const r of recent) {
    const { category } = classifyBP(r.systolic, r.diastolic);
    const bpScore = getBPScore(category);
    const pulseScore = getPulseScore(r.pulse);
    totalScore += (bpScore * 0.7 + pulseScore * 0.3);
  }

  const avgScore = totalScore / recent.length;
  // Apply consistency bonus
  const variance = calculateVariance(recent.map(r => r.systolic));
  const consistencyBonus = Math.max(0, 10 - variance / 5);
  return Math.min(100, Math.round(avgScore + consistencyBonus));
}

function getBPScore(category: BPCategory): number {
  const scores: Record<BPCategory, number> = {
    normal: 95,
    elevated: 70,
    stage1: 50,
    stage2: 25,
    crisis: 5,
    hypotension: 45,
  };
  return scores[category];
}

function getPulseScore(pulse: number): number {
  if (pulse >= 60 && pulse <= 100) return 95;
  if (pulse >= 50 && pulse < 60)   return 75;
  if (pulse > 100 && pulse <= 110) return 70;
  if (pulse > 110 && pulse <= 130) return 50;
  if (pulse < 50)                  return 40;
  return 20;
}

function calculateVariance(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map(v => (v - mean) ** 2);
  return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
}

// Health score color
export function getHealthScoreColor(score: number): string {
  if (score >= 80) return '#22C55E';
  if (score >= 60) return '#EAB308';
  if (score >= 40) return '#F97316';
  return '#EF4444';
}

export function getHealthScoreLabel(score: number): string {
  if (score >= 90) return 'Excellent';
  if (score >= 80) return 'Very Good';
  if (score >= 70) return 'Good';
  if (score >= 60) return 'Fair';
  if (score >= 40) return 'Poor';
  return 'Critical';
}

// Format BP reading
export function formatBP(systolic: number, diastolic: number): string {
  return `${systolic}/${diastolic} mmHg`;
}

// Moving average calculation
export function movingAverage(data: number[], windowSize: number): number[] {
  return data.map((_, idx) => {
    const start = Math.max(0, idx - windowSize + 1);
    const window = data.slice(start, idx + 1);
    return Math.round(window.reduce((a, b) => a + b, 0) / window.length);
  });
}

// Format date for display
export function formatReadingDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatReadingTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

// Trend calculation
export type Trend = 'up' | 'down' | 'flat';

export function calculateTrend(current: number, previous: number): Trend {
  const diff = ((current - previous) / previous) * 100;
  if (diff > 2) return 'up';
  if (diff < -2) return 'down';
  return 'flat';
}

export function getTrendIcon(trend: Trend): string {
  if (trend === 'up') return '↑';
  if (trend === 'down') return '↓';
  return '→';
}

export function getTrendClass(trend: Trend, isBloodPressure = true): string {
  if (trend === 'flat') return 'trend-flat';
  // For BP, up is bad (red), down is good (green)
  if (isBloodPressure) {
    return trend === 'up' ? 'trend-up' : 'trend-down';
  }
  // For health score, up is good
  return trend === 'up' ? 'trend-down' : 'trend-up';
}

// BP reference ranges for chart annotations
export const BP_REFERENCE_RANGES = [
  { label: 'Hypotension', min: 0, max: 90, color: 'rgba(168,85,247,0.1)' },
  { label: 'Normal', min: 90, max: 120, color: 'rgba(34,197,94,0.08)' },
  { label: 'Elevated', min: 120, max: 130, color: 'rgba(234,179,8,0.08)' },
  { label: 'Stage 1', min: 130, max: 140, color: 'rgba(249,115,22,0.08)' },
  { label: 'Stage 2', min: 140, max: 180, color: 'rgba(239,68,68,0.08)' },
  { label: 'Crisis', min: 180, max: 250, color: 'rgba(220,38,38,0.12)' },
];
