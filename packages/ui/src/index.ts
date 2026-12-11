import type { BatchStatus, MortalityReason, ProductionStage } from '@farm/types';

export const themeTokens = {
  colors: {
    primary: '#15803d', // Emerald/Green 700
    primaryLight: '#dcfce7',
    primaryDark: '#14532d',
    nursery: '#0284c7', // Sky 600
    nurseryBg: '#e0f2fe',
    finishing: '#d97706', // Amber 600
    finishingBg: '#fef3c7',
    danger: '#dc2626',
    dangerBg: '#fee2e2',
    surface: '#ffffff',
    background: '#f8fafc',
    border: '#e2e8f0',
    text: '#0f172a',
    textMuted: '#64748b',
  },
  radius: {
    sm: 6,
    md: 10,
    lg: 14,
  },
} as const;

export const STAGE_LABELS: Record<ProductionStage, string> = {
  NURSERY: 'Дорощування',
  FINISHING: 'Відгодівля',
};

export const STATUS_LABELS: Record<BatchStatus, string> = {
  ACTIVE: 'Активна',
  CLOSED: 'Завершена',
  ARCHIVED: 'Архів',
};

export const MORTALITY_REASON_LABELS: Record<MortalityReason, string> = {
  DISEASE: 'Хвороба',
  INJURY: 'Травма',
  WEAKNESS: 'Слабкість / відставання',
  CULLING: 'Вибракування',
  UNKNOWN: 'Інше / невідомо',
};

export function formatWeightKg(value: number): string {
  return `${value.toFixed(1)} кг`;
}

export function formatAdgGrams(grams: number): string {
  return `${Math.round(grams)} г/доба`;
}

export function formatFcr(fcr: number): string {
  return fcr > 0 ? fcr.toFixed(2) : '—';
}

export function formatPercent(value: number): string {
  return `${value.toFixed(2)}%`;
}

export function calculateProgressPercent(
  startWeight: number,
  currentWeight: number,
  targetWeight: number,
): number {
  if (targetWeight <= startWeight) return 100;
  const raw = ((currentWeight - startWeight) / (targetWeight - startWeight)) * 100;
  return Math.max(0, Math.min(100, Math.round(raw)));
}
