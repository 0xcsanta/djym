/**
 * Séances terminées (lues dans Supabase) et calculs de l'accueil : semaine en cours,
 * 8 dernières semaines, muscles travaillés. Les règles RLS limitent la lecture à ses propres séances.
 */
import { supabase } from '@/lib/supabase';
import type { SetType } from '@/lib/workout-store';

export type LoggedSet = {
  /** seulement quand la séance est lue seule (fetchWorkout), pour pouvoir la corriger */
  id?: string;
  position: number;
  set_type: SetType;
  weight_kg: number | null;
  reps: number | null;
  duration_seconds: number | null;
  distance_m: number | null;
  /** moment où la série a été cochée (absent des séances importées) */
  completed_at?: string | null;
};

export type LoggedExercise = {
  id: string;
  exercise_id: string;
  position: number;
  notes: string | null;
  superset_group: number | null;
  sets: LoggedSet[];
};

export type LoggedWorkout = {
  id: string;
  name: string;
  notes: string | null;
  started_at: string;
  ended_at: string;
  /** routine d'origine (absent des séances libres, importées, ou gardées avant cette version) */
  routine_id?: string | null;
  workout_exercises: LoggedExercise[];
};

const SELECT =
  'id, name, notes, started_at, ended_at, routine_id, workout_exercises (id, exercise_id, position, notes, superset_group, ' +
  'sets (position, set_type, weight_kg, reps, duration_seconds, distance_m, completed_at))';

/** Avec l'identifiant des séries. */
const SELECT_ONE = SELECT.replace('sets (', 'sets (id, ');

const num = (v: number | string | null) => (v === null ? null : Number(v));

function normalizeWorkout(w: LoggedWorkout): LoggedWorkout {
  return {
    ...w,
    workout_exercises: [...w.workout_exercises]
      .sort((a, b) => a.position - b.position)
      .map((ex) => ({
        ...ex,
        sets: [...ex.sets]
          .sort((a, b) => a.position - b.position)
          .map((s) => ({
            ...s,
            weight_kg: num(s.weight_kg),
            reps: num(s.reps),
            duration_seconds: num(s.duration_seconds),
            distance_m: num(s.distance_m),
          })),
      })),
  };
}

/** Séances les plus récentes d'abord. `since` limite à une période (statistiques). */
export async function fetchWorkouts(opts: { since?: Date; limit: number }): Promise<LoggedWorkout[] | null> {
  let q = supabase.from('workouts').select(SELECT).order('started_at', { ascending: false }).limit(opts.limit);
  if (opts.since) q = q.gte('started_at', opts.since.toISOString());
  const { data, error } = await q;
  if (error || !data) return null;
  return (data as unknown as LoggedWorkout[]).map(normalizeWorkout);
}

export async function fetchWorkout(id: string): Promise<LoggedWorkout | null | 'missing'> {
  const { data, error } = await supabase.from('workouts').select(SELECT_ONE).eq('id', id).maybeSingle();
  if (error) return null;
  if (!data) return 'missing';
  return normalizeWorkout(data as unknown as LoggedWorkout);
}

export async function deleteWorkout(id: string): Promise<boolean> {
  const { error } = await supabase.from('workouts').delete().eq('id', id);
  return !error;
}

// ---------------------------------------------------------------------------
// Calculs
// ---------------------------------------------------------------------------

const isWork = (s: LoggedSet) => s.set_type !== 'warmup';

/** Volume = somme charge × reps des séries de travail (kg). */
export function workoutVolume(w: LoggedWorkout): number {
  let v = 0;
  for (const ex of w.workout_exercises)
    for (const s of ex.sets) if (isWork(s)) v += (s.weight_kg ?? 0) * (s.reps ?? 0);
  return v;
}

export function workoutSets(w: LoggedWorkout): number {
  return w.workout_exercises.reduce((n, ex) => n + ex.sets.filter(isWork).length, 0);
}

export function workoutMinutes(w: LoggedWorkout): number {
  return Math.max(0, (new Date(w.ended_at).getTime() - new Date(w.started_at).getTime()) / 60000);
}

/** Lundi 0 h (heure locale) de la semaine de `d`. */
export function weekStart(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

export function addDays(d: Date, days: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

export type WeekStats = { workouts: number; volume: number; sets: number; minutes: number };

export function statsFor(list: LoggedWorkout[], from: Date, to: Date): WeekStats {
  const inRange = list.filter((w) => {
    const t = new Date(w.started_at).getTime();
    return t >= from.getTime() && t < to.getTime();
  });
  return {
    workouts: inRange.length,
    volume: inRange.reduce((a, w) => a + workoutVolume(w), 0),
    sets: inRange.reduce((a, w) => a + workoutSets(w), 0),
    minutes: inRange.reduce((a, w) => a + workoutMinutes(w), 0),
  };
}

/** Statistiques des `count` dernières semaines, de la plus ancienne à la semaine en cours. */
export function weeklyStats(list: LoggedWorkout[], now: Date, count: number): { start: Date; stats: WeekStats }[] {
  const current = weekStart(now);
  return Array.from({ length: count }, (_, i) => {
    const start = addDays(current, -7 * (count - 1 - i));
    return { start, stats: statsFor(list, start, addDays(start, 7)) };
  });
}

/** Séries de travail par muscle principal, du plus travaillé au moins travaillé. */
export function muscleSets(
  list: LoggedWorkout[],
  muscleOf: (exerciseId: string) => string | undefined,
): { muscle: string; sets: number }[] {
  const counts = new Map<string, number>();
  for (const w of list)
    for (const ex of w.workout_exercises) {
      const m = muscleOf(ex.exercise_id) ?? 'other';
      counts.set(m, (counts.get(m) ?? 0) + ex.sets.filter(isWork).length);
    }
  return [...counts.entries()]
    .filter(([, n]) => n > 0)
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort((a, b) => b.sets - a.sets);
}

/** « 1 h 05 » ou « 48 min ». */
export function formatMinutes(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

export type Insight = { key: string; params?: Record<string, string | number> };

/** Phrases « À retenir » de l'accueil, de la plus utile à la moins utile. */
export function insights(opts: {
  cur: WeekStats;
  prev: WeekStats;
  weeks: { stats: WeekStats }[];
  goal: number;
  topMuscle?: { muscle: string; sets: number };
}): Insight[] {
  const { cur, prev, weeks, goal, topMuscle } = opts;
  const out: Insight[] = [];
  if (cur.workouts >= goal) out.push({ key: 'goalReached', params: { count: cur.workouts } });
  if (prev.volume > 0 && cur.volume > prev.volume * 1.05)
    out.push({ key: 'volumeUp', params: { pct: Math.round((cur.volume / prev.volume - 1) * 100) } });
  // semaines d'affilée avec au moins une séance, en comptant la semaine en cours si elle en a une
  let streak = 0;
  for (let i = weeks.length - 1; i >= 0; i--) {
    if (weeks[i].stats.workouts > 0) streak++;
    else if (i !== weeks.length - 1) break;
  }
  if (streak >= 2) out.push({ key: 'streak', params: { count: streak } });
  if (cur.workouts === 0 && prev.workouts > 0) out.push({ key: 'comeback', params: { count: prev.workouts } });
  if (topMuscle) out.push({ key: 'topMuscle', params: { sets: topMuscle.sets } });
  if (cur.workouts < goal) out.push({ key: 'toGoal', params: { count: goal - cur.workouts } });
  return out;
}

/** Toutes les séances (export), par pages de 200. */
export async function fetchAllWorkouts(): Promise<LoggedWorkout[] | null> {
  const all: LoggedWorkout[] = [];
  for (let from = 0; ; from += 200) {
    const { data, error } = await supabase
      .from('workouts')
      .select(SELECT)
      .order('started_at', { ascending: false })
      .order('id') // deux séances à la même heure : même ordre d'une page à l'autre
      .range(from, from + 199);
    if (error || !data) return null;
    all.push(...(data as unknown as LoggedWorkout[]).map(normalizeWorkout));
    if (data.length < 200) break;
  }
  return all;
}
