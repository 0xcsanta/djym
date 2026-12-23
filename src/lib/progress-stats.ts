/** Chiffres de l'onglet Progrès, calculés sur le téléphone à partir des séances des 8 dernières semaines. */
import { addDays, weekStart, workoutSets, type LoggedWorkout, type WeekStats } from '@/lib/feed';
import { estimated1RM } from '@/lib/workout-math';

/** Semaines d'affilée avec au moins une séance. La semaine en cours compte si elle en a déjà une. */
export function weekStreak(weeks: { stats: WeekStats }[]): number {
  let streak = 0;
  for (let i = weeks.length - 1; i >= 0; i--) {
    if (weeks[i].stats.workouts > 0) streak++;
    else if (i !== weeks.length - 1) break;
  }
  return streak;
}

export type Day = { date: Date; sets: number; future: boolean };

/** Une colonne par semaine, une case par jour (lundi en haut). */
export function activity(list: LoggedWorkout[], now: Date, weeks: number): Day[][] {
  const sets = new Map<string, number>();
  for (const w of list) {
    const key = new Date(w.started_at).toDateString();
    // une séance sans série de travail compte quand même comme un jour d'entraînement
    sets.set(key, (sets.get(key) ?? 0) + Math.max(1, workoutSets(w)));
  }
  const first = addDays(weekStart(now), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, i) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(first, i * 7 + d);
      return { date, sets: sets.get(date.toDateString()) ?? 0, future: date.getTime() > now.getTime() };
    }),
  );
}

export type Trend = { exerciseId: string; values: number[]; best: number; change: number };
const MIN_SESSIONS = 3;

/** Exercices faits le plus souvent, avec leur 1RM estimé à chaque séance. */
export function strengthTrends(list: LoggedWorkout[], count: number): Trend[] {
  const byExercise = new Map<string, number[]>();
  for (const w of [...list].sort((a, b) => a.started_at.localeCompare(b.started_at))) {
    const today = new Map<string, number>();
    for (const ex of w.workout_exercises)
      for (const s of ex.sets) {
        const e = s.set_type === 'warmup' ? null : estimated1RM(s.weight_kg, s.reps);
        if (e !== null && e > (today.get(ex.exercise_id) ?? 0)) today.set(ex.exercise_id, e);
      }
    for (const [id, e] of today) byExercise.set(id, [...(byExercise.get(id) ?? []), e]);
  }
  return [...byExercise.entries()]
    .filter(([, v]) => v.length >= MIN_SESSIONS)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, count)
    .map(([exerciseId, values]) => ({
      exerciseId,
      values,
      best: Math.max(...values),
      change: Math.round((values[values.length - 1] / values[0] - 1) * 100),
    }));
}
