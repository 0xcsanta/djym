/** Derniers records, d'après les séances des 8 dernières semaines et le meilleur 1RM estimé de toujours. */
import type { LoggedSet, LoggedWorkout } from '@/lib/feed';
import { estimated1RM } from '@/lib/workout-math';
import type { ExerciseHistory } from '@/lib/workout-store';

export type RecentRecord = { exerciseId: string; at: string; set: LoggedSet };

/**
 * Une série est un record si elle atteint le meilleur 1RM de toujours et si une séance d'avant faisait moins
 * bien. Sans séance d'avant (exercice tout nouveau), ce n'est pas un record.
 */
export function recentRecords(workouts: LoggedWorkout[], history: Record<string, ExerciseHistory>): RecentRecord[] {
  const out: RecentRecord[] = [];
  const seen = new Set<string>();
  const found = new Set<string>();
  const oldestFirst = [...workouts].sort((a, b) => a.started_at.localeCompare(b.started_at));
  for (const w of oldestFirst) {
    const here = new Set<string>();
    for (const ex of w.workout_exercises) {
      const id = ex.exercise_id;
      here.add(id);
      const best = history[id]?.bestE1rm;
      if (!best || found.has(id)) continue;
      const set = ex.sets.find((s) => s.set_type !== 'warmup' && (estimated1RM(s.weight_kg, s.reps) ?? 0) >= best * 0.9995);
      if (!set) continue;
      found.add(id);
      if (seen.has(id)) out.push({ exerciseId: id, at: w.started_at, set });
    }
    for (const id of here) seen.add(id);
  }
  return out.reverse();
}
