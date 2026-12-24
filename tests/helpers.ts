import type { LibraryExercise, Tracking } from '@/lib/exercises';
import type { LoggedWorkout } from '@/lib/feed';
import type { HistorySet, SetType } from '@/lib/workout-store';

/** Série déjà enregistrée : charge en kg, répétitions, type. */
export const past = (weight_kg: number | null, reps: number | null, set_type: SetType = 'normal'): HistorySet => ({
  set_type,
  weight_kg,
  reps,
  duration_seconds: null,
  distance_m: null,
});

let n = 0;

/** Séance enregistrée d'une heure, commencée à l'heure locale donnée : { exercice: séries }. */
export function logged(start: string, exercises: Record<string, HistorySet[]>): LoggedWorkout {
  n += 1;
  const at = new Date(start);
  return {
    id: `w${n}`,
    name: 'Séance',
    notes: null,
    started_at: at.toISOString(),
    ended_at: new Date(at.getTime() + 3600_000).toISOString(),
    workout_exercises: Object.entries(exercises).map(([exercise_id, sets], position) => ({
      id: `w${n}-${position}`,
      exercise_id,
      position,
      notes: null,
      superset_group: null,
      sets: sets.map((s, i) => ({ ...s, position: i })),
    })),
  };
}

export const exercise = (id: string, tracking: Tracking = 'weight_reps', equipment = 'barbell'): LibraryExercise => ({
  id,
  slug: id,
  name_fr: id,
  name_en: id,
  primary_muscle: 'chest',
  secondary_muscles: [],
  equipment,
  tracking,
  owner_id: null,
  media_paths: [],
});
