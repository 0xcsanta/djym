/**
 * Progression automatique (« double progression ») et échauffement.
 * On reste dans une fourchette de répétitions ; quand toutes les séries de travail atteignent
 * le haut de la fourchette, on ajoute un petit poids et on repart du bas de la fourchette.
 */
import { currentUnit, fromUnit, LB, toUnit, type WeightUnit } from '@/lib/units';
import { BAR_WEIGHT } from '@/lib/workout-math';
import type { HistorySet } from '@/lib/workout-store';

export type TrainingGoal = 'strength' | 'hypertrophy' | 'endurance';
export const TRAINING_GOALS: TrainingGoal[] = ['strength', 'hypertrophy', 'endurance'];

/** Fourchettes de répétitions courantes pour chaque objectif. */
export const GOAL_RANGES: Record<TrainingGoal, [number, number]> = {
  strength: [3, 6],
  hypertrophy: [8, 12],
  endurance: [15, 20],
};

/** Plus petit écart de charge disponible selon le matériel, en kg. En livres, tout va de 5 en 5. */
export function weightStep(equipment: string, unit: WeightUnit = currentUnit()): number {
  if (unit === 'lb') return 5 * LB;
  switch (equipment) {
    case 'dumbbell':
      return 2;
    case 'kettlebell':
      return 4;
    default:
      return 2.5;
  }
}

/** Fourchette écrite dans la note de l'exercice (« Objectif : 8–10 répétitions »). */
export function rangeFromNotes(notes: string): [number, number] | null {
  const m = /(\d{1,2})\s*[–-]\s*(\d{1,2})/.exec(notes);
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return a >= 1 && b >= a && b <= 50 ? [a, b] : null;
}

export type Suggestion = {
  weight: number;
  reps: number;
  /**
   * increase : on monte la charge ; reps : même charge, une répétition de plus ; hold : on consolide ;
   * deload : semaine de décharge, charge allégée
   */
  kind: 'increase' | 'reps' | 'hold' | 'deload';
  /** écart avec la dernière charge de travail, en kg */
  delta: number;
};

/**
 * Prochaine cible d'après la dernière séance de l'exercice.
 * Renvoie null s'il n'y a pas de séance précédente avec charge et répétitions.
 */
export function suggestNext(lastSets: HistorySet[], range: [number, number], equipment: string, unit: WeightUnit): Suggestion | null {
  const working = lastSets.filter(
    (s) => s.set_type !== 'warmup' && s.weight_kg !== null && s.reps !== null && Number(s.reps) > 0,
  );
  if (!working.length) return null;
  const top = Math.max(...working.map((s) => Number(s.weight_kg)));
  const atTop = working.filter((s) => Number(s.weight_kg) === top).map((s) => Number(s.reps));
  const [low, high] = range;

  if (atTop.every((r) => r >= high)) {
    const step = top === 0 ? 0 : weightStep(equipment, unit);
    // une charge notée dans l'autre unité ne tombe pas juste (61,23 kg, 176,4 lb) : on repart sur une charge qui existe
    const next = toUnit(top + step, unit);
    const weight = round(next % 0.25 === 0 || !step ? top + step : fromUnit(Math.round(next / 2.5) * 2.5, unit));
    return { weight, reps: low, kind: step ? 'increase' : 'reps', delta: round(weight - top) };
  }
  const worst = Math.min(...atTop);
  if (worst < low) return { weight: top, reps: low, kind: 'hold', delta: 0 };
  return { weight: top, reps: Math.min(high, worst + 1), kind: 'reps', delta: 0 };
}

/** Part de la charge gardée pendant la semaine de décharge. */
export const DELOAD_FACTOR = 0.85;

/**
 * Cible de la semaine de décharge : environ 85 % de la dernière charge de travail, mêmes répétitions,
 * arrondie au matériel. Le delta (négatif) indique la baisse en kg.
 */
export function deloadTarget(lastSets: HistorySet[], equipment: string, unit: WeightUnit): Suggestion | null {
  const working = lastSets.filter(
    (s) => s.set_type !== 'warmup' && s.weight_kg !== null && s.reps !== null && Number(s.reps) > 0,
  );
  if (!working.length) return null;
  const top = Math.max(...working.map((s) => Number(s.weight_kg)));
  const reps = Math.max(...working.filter((s) => Number(s.weight_kg) === top).map((s) => Number(s.reps)));
  if (top <= 0) return { weight: 0, reps, kind: 'deload', delta: 0 };
  const step = weightStep(equipment, unit);
  const weight = Math.max(step, Math.round((top * DELOAD_FACTOR) / step) * step);
  return { weight: round(Math.min(weight, top)), reps, kind: 'deload', delta: round(Math.min(weight, top) - top) };
}

export type WarmupSet = { weight: number; reps: number };

/**
 * Séries d'échauffement avant une charge de travail : 40 % × 8, 60 % × 5, 80 % × 3,
 * arrondies au matériel. À la barre, on commence par la barre seule (20 kg ou 45 lb).
 */
export function warmupSets(workWeight: number, equipment: string, unit: WeightUnit): WarmupSet[] {
  if (workWeight <= 0) return [];
  const step = weightStep(equipment, unit);
  const bar = equipment === 'barbell' ? fromUnit(BAR_WEIGHT[unit], unit) : 0;
  const steps: [number, number][] = [
    [0.4, 8],
    [0.6, 5],
    [0.8, 3],
  ];
  const out: WarmupSet[] = [];
  if (bar && workWeight > bar + step) out.push({ weight: bar, reps: 10 });
  for (const [pct, reps] of steps) {
    const w = round(Math.max(bar, Math.round((workWeight * pct) / step) * step));
    const last = out[out.length - 1]?.weight ?? 0;
    if (w > last && w < workWeight) out.push({ weight: w, reps });
  }
  return out;
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
