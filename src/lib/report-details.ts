/** Statistiques détaillées d'un rapport, calculées sur l'appareil à partir des séances de la période. */
import type { Measurement } from '@/lib/body';
import { estimateKcal } from '@/lib/calories';
import { addDays, weekStart, workoutMinutes, type LoggedExercise, type LoggedSet, type LoggedWorkout } from '@/lib/feed';
import type { Period } from '@/lib/report';
import { localDay } from '@/lib/supplements';
import { estimated1RM } from '@/lib/workout-math';

/** Plages de répétitions : lourd (jusqu'à 6), moyen (7 à 12), long (13 et plus). */
export const REP_RANGES = ['strength', 'muscle', 'endurance'] as const;
export type RepRange = (typeof REP_RANGES)[number];
export const SET_KINDS = ['warmup', 'failure', 'drop', 'superset'] as const;
export type SetKind = (typeof SET_KINDS)[number];

export type Details = {
  reps: number;
  /** durée moyenne d'une séance (minutes) */
  average: number;
  /** temps habituel entre deux séries cochées (secondes), null si on n'en sait pas assez */
  gap: number | null;
  kcal: number | null;
  meters: number;
  /** exercices différents */
  exercises: number;
  /** série la plus lourde de la période */
  heaviest: { exerciseId: string; set: LoggedSet } | null;
  ranges: Record<RepRange, number>;
  kinds: Record<SetKind, number>;
  /** exercices, du plus au moins travaillé */
  top: { exerciseId: string; sets: number; volume: number }[];
};

const MIN_GAPS = 5;

/** Secondes entre deux séries d'un même exercice. Trop court (coché après coup) ou trop long (pause) : on ignore. */
function gapsOf(ex: LoggedExercise): number[] {
  // en superset, on enchaîne deux exercices : l'écart ne dit rien du repos
  if (ex.superset_group !== null) return [];
  const at = ex.sets.flatMap((s) => (s.completed_at ? [new Date(s.completed_at).getTime()] : [])).sort((a, b) => a - b);
  return at.slice(1).flatMap((v, i) => {
    const gap = (v - at[i]) / 1000;
    return gap >= 20 && gap <= 900 ? [gap] : [];
  });
}

function median(values: number[]): number {
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/** Poids noté le plus récent à cette date, sinon le premier noté ensuite. `list` : la plus récente d'abord. */
function weightAt(list: Measurement[], day: string): number | null {
  const known = list.filter((m) => m.weight_kg !== null);
  return (known.find((m) => m.measured_on <= day) ?? known[known.length - 1])?.weight_kg ?? null;
}

export function detailsOf(list: LoggedWorkout[], measurements: Measurement[] | null): Details {
  const out: Details = {
    reps: 0,
    average: list.length ? list.reduce((a, w) => a + workoutMinutes(w), 0) / list.length : 0,
    gap: null,
    kcal: null,
    meters: 0,
    exercises: 0,
    heaviest: null,
    ranges: { strength: 0, muscle: 0, endurance: 0 },
    kinds: { warmup: 0, failure: 0, drop: 0, superset: 0 },
    top: [],
  };
  const gaps: number[] = [];
  const byExercise = new Map<string, { sets: number; volume: number }>();
  for (const w of list) {
    const kg = measurements ? weightAt(measurements, localDay(new Date(w.started_at))) : null;
    if (kg) out.kcal = (out.kcal ?? 0) + estimateKcal(kg, workoutMinutes(w));
    for (const ex of w.workout_exercises) {
      gaps.push(...gapsOf(ex));
      const total = byExercise.get(ex.exercise_id) ?? { sets: 0, volume: 0 };
      for (const s of ex.sets) {
        if (s.set_type === 'warmup') {
          out.kinds.warmup += 1;
          continue;
        }
        if (s.set_type === 'failure' || s.set_type === 'drop') out.kinds[s.set_type] += 1;
        if (ex.superset_group !== null) out.kinds.superset += 1;
        total.sets += 1;
        total.volume += (s.weight_kg ?? 0) * (s.reps ?? 0);
        out.meters += s.distance_m ?? 0;
        if (!s.reps) continue;
        out.reps += s.reps;
        out.ranges[s.reps <= 6 ? 'strength' : s.reps <= 12 ? 'muscle' : 'endurance'] += 1;
        const best = out.heaviest?.set;
        const kgSet = s.weight_kg ?? 0;
        if (kgSet > (best?.weight_kg ?? 0) || (best && kgSet === best.weight_kg && s.reps > (best.reps ?? 0)))
          out.heaviest = { exerciseId: ex.exercise_id, set: s };
      }
      if (total.sets) byExercise.set(ex.exercise_id, total);
    }
  }
  if (gaps.length >= MIN_GAPS) out.gap = Math.round(median(gaps) / 5) * 5;
  out.exercises = byExercise.size;
  out.top = [...byExercise.entries()]
    .map(([exerciseId, v]) => ({ exerciseId, ...v }))
    .sort((a, b) => b.sets - a.sets || b.volume - a.volume);
  return out;
}

export type CalendarDay = { date: Date; inside: boolean; future: boolean; workouts: LoggedWorkout[] };

/** Semaines de la période, du lundi au dimanche. Les jours d'un autre mois sont marqués `inside: false`. */
export function calendarOf(list: LoggedWorkout[], period: Period, now: Date): CalendarDay[][] {
  const byDay = new Map<string, LoggedWorkout[]>();
  for (const w of list) {
    const key = localDay(new Date(w.started_at));
    byDay.set(key, [...(byDay.get(key) ?? []), w]);
  }
  const weeks: CalendarDay[][] = [];
  for (let monday = weekStart(period.start); monday < period.end; monday = addDays(monday, 7))
    weeks.push(
      Array.from({ length: 7 }, (_, i) => {
        const date = addDays(monday, i);
        return { date, inside: date >= period.start && date < period.end, future: date > now, workouts: byDay.get(localDay(date)) ?? [] };
      }),
    );
  return weeks;
}

/** Jours de la période déjà commencés, au format AAAA-MM-JJ. */
export function daysOf(period: Period, now: Date): string[] {
  const out: string[] = [];
  for (let d = period.start; d < period.end && d <= now; d = addDays(d, 1)) out.push(localDay(d));
  return out;
}

const MIN_FOR_HOUR = 3;

/** Heure habituelle de début (0 à 23), si la plupart des séances tombent à moins de 2 h de là. */
export function usualHour(list: LoggedWorkout[]): number | null {
  if (list.length < MIN_FOR_HOUR) return null;
  const hours = list.map((w) => {
    const d = new Date(w.started_at);
    return d.getHours() + d.getMinutes() / 60;
  });
  const mid = median(hours);
  return hours.filter((h) => Math.abs(h - mid) <= 2).length >= hours.length * 0.6 ? Math.round(mid) % 24 : null;
}

/** Meilleure force estimée rapportée au poids du corps : utile pour se comparer à soi-même quand le poids change. */
export function strengthRatio(list: LoggedWorkout[], measurements: Measurement[] | null): { exerciseId: string; ratio: number } | null {
  if (!measurements) return null;
  let best: { exerciseId: string; ratio: number } | null = null;
  for (const w of list) {
    const kg = weightAt(measurements, localDay(new Date(w.started_at)));
    if (!kg) continue;
    for (const ex of w.workout_exercises)
      for (const s of ex.sets) {
        const e = s.set_type === 'warmup' ? null : estimated1RM(s.weight_kg, s.reps);
        if (e && e / kg > (best?.ratio ?? 0)) best = { exerciseId: ex.exercise_id, ratio: e / kg };
      }
  }
  return best;
}
