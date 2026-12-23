/**
 * Rapports de la semaine et du mois, calculés sur l'appareil à partir de toutes les séances :
 * ils sont donc toujours à jour, même après un import ou une séance supprimée.
 */
import type { Tracking } from '@/lib/exercises';
import { addDays, muscleSets, statsFor, weekStart, workoutVolume, type LoggedSet, type LoggedWorkout, type WeekStats } from '@/lib/feed';
import { estimated1RM } from '@/lib/workout-math';

export type ReportKind = 'week' | 'month';
export type Period = { kind: ReportKind; start: Date; end: Date };

/** Semaine (du lundi) ou mois. `offset` : 0 = en cours, -1 = précédent. */
export function periodAt(kind: ReportKind, now: Date, offset: number): Period {
  if (kind === 'week') {
    const start = addDays(weekStart(now), 7 * offset);
    return { kind, start, end: addDays(start, 7) };
  }
  return {
    kind,
    start: new Date(now.getFullYear(), now.getMonth() + offset, 1),
    end: new Date(now.getFullYear(), now.getMonth() + offset + 1, 1),
  };
}

/** Un nouveau bilan vient-il de tomber ? Semaine : lundi et mardi. Mois : du 1er au 3. */
export function freshReport(workouts: LoggedWorkout[]): ReportKind | null {
  const now = new Date();
  const ready = (kind: ReportKind) => {
    const { start, end } = periodAt(kind, now, -1);
    return statsFor(workouts, start, end).workouts > 0 ? kind : null;
  };
  const weekday = (now.getDay() + 6) % 7;
  return (now.getDate() <= 3 && ready('month')) || (weekday <= 1 && ready('week')) || null;
}

/** Décalage de la période qui contient `date` (0 = en cours, -1 = précédente…). */
export function offsetOf(kind: ReportKind, now: Date, date: Date): number {
  if (kind === 'month') return (date.getFullYear() - now.getFullYear()) * 12 + date.getMonth() - now.getMonth();
  return Math.round((weekStart(date).getTime() - weekStart(now).getTime()) / (7 * 86400000));
}

/** Période d'avant. Si `p` est en cours, on s'arrête au même moment, sinon la comparaison serait injuste. */
export function previous(p: Period, now: Date): { start: Date; end: Date } {
  const { start, end } = periodAt(p.kind, p.start, -1);
  if (now >= p.end) return { start, end };
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - p.start.getTime()) / 86400000);
  const cut = addDays(start, days);
  cut.setHours(now.getHours(), now.getMinutes());
  return { start, end: cut < end ? cut : end };
}

/** Ce qu'on compare pour un exercice : 1RM estimé (kg), répétitions, secondes ou mètres. */
export type Measure = 'e1rm' | 'reps' | 'seconds' | 'meters';
type Best = { value: number; set: LoggedSet };
type Bests = Partial<Record<Measure, Best>>;

export type ExerciseChange = {
  exerciseId: string;
  measure: Measure;
  /** meilleure série de la période */
  set: LoggedSet;
  value: number;
  /** valeur battue ou comparée ; null si l'exercice n'avait pas encore de charge */
  before: number | null;
};

export type Report = {
  period: Period;
  current: boolean;
  stats: WeekStats;
  before: WeekStats;
  /** meilleures valeurs jamais faites, battues pendant la période */
  records: ExerciseChange[];
  /** autres exercices comparés à la période de référence, de la plus forte hausse à la plus forte baisse */
  changes: ExerciseChange[];
  /** exercices faits pour la première fois (0 pour la toute première période) */
  firstTimes: number;
  muscles: { muscle: string; sets: number; before: number }[];
  biggest: { workout: LoggedWorkout; volume: number } | null;
  /** semaines commencées dans le mois : combien ont atteint l'objectif */
  goalWeeks: { reached: number; total: number };
  /** séances avant cette période ? sinon ni records ni comparaison */
  hasHistory: boolean;
};

/** Pour une semaine, on compare aux 4 semaines d'avant : tous les exercices ne reviennent pas chaque semaine. */
const REFERENCE_DAYS = 28;

function bestsOf(list: LoggedWorkout[]): Map<string, Bests> {
  const map = new Map<string, Bests>();
  const keep = (b: Bests, m: Measure, value: number | null, set: LoggedSet) => {
    if (value && value > (b[m]?.value ?? 0)) b[m] = { value, set };
  };
  for (const w of list)
    for (const ex of w.workout_exercises) {
      const b = map.get(ex.exercise_id) ?? {};
      map.set(ex.exercise_id, b);
      for (const s of ex.sets) {
        if (s.set_type === 'warmup') continue;
        keep(b, 'e1rm', estimated1RM(s.weight_kg, s.reps), s);
        // répétitions comparées seulement au poids du corps : avec une charge, c'est le 1RM qui compte
        if (!s.weight_kg) keep(b, 'reps', s.reps, s);
        keep(b, 'seconds', s.duration_seconds, s);
        keep(b, 'meters', s.distance_m, s);
      }
    }
  return map;
}

function measureFor(tracking: Tracking, b: Bests): Measure | null {
  const order: Measure[] =
    tracking === 'weight_reps' ? ['e1rm', 'reps'] : tracking === 'reps' ? ['reps'] : tracking === 'duration' ? ['seconds'] : ['meters', 'seconds'];
  return order.find((m) => b[m]) ?? null;
}

export const between = (list: LoggedWorkout[], from: Date, to: Date) =>
  list.filter((w) => {
    const at = new Date(w.started_at).getTime();
    return at >= from.getTime() && at < to.getTime();
  });

/** En dessous de 1 % d'écart, on parle de charge stable. */
export const STABLE = 0.01;
export const gainOf = (c: ExerciseChange) => c.value / (c.before ?? c.value) - 1;

/** Exercices en progrès (records compris), sur ceux qu'on peut comparer. */
export function progressOf({ records, changes }: Report): { up: number; compared: number } {
  return { up: records.length + changes.filter((c) => gainOf(c) >= STABLE).length, compared: records.length + changes.length };
}

export function buildReport(
  all: LoggedWorkout[],
  period: Period,
  opts: { now: Date; goal: number; trackingOf: (id: string) => Tracking; muscleOf: (id: string) => string | undefined },
): Report {
  const { now, goal, trackingOf, muscleOf } = opts;
  const inside = between(all, period.start, period.end);
  const past = between(all, new Date(0), period.start);
  const prev = previous(period, now);
  const reference = period.kind === 'week' ? between(past, addDays(period.start, -REFERENCE_DAYS), period.start) : between(past, periodAt('month', period.start, -1).start, period.start);

  const best = bestsOf(inside);
  const ever = bestsOf(past);
  const recent = bestsOf(reference);
  const records: ExerciseChange[] = [];
  const changes: ExerciseChange[] = [];
  let firstTimes = 0;
  for (const [exerciseId, b] of best) {
    const old = ever.get(exerciseId);
    if (!old) {
      firstTimes += 1;
      continue;
    }
    const measure = measureFor(trackingOf(exerciseId), b);
    if (!measure) continue;
    const { value, set } = b[measure] as Best;
    const top = old[measure]?.value ?? null;
    // un poil au-dessus à cause des arrondis : pas un record
    if (top === null || value > top * 1.0005) {
      // première charge après du poids du corps : un record aussi ; toute autre première mesure n'en est pas un
      if (top !== null || (measure === 'e1rm' && old.reps)) records.push({ exerciseId, measure, set, value, before: top });
      continue;
    }
    const base = recent.get(exerciseId)?.[measure]?.value;
    if (base) changes.push({ exerciseId, measure, set, value, before: base });
  }
  const gain = (c: ExerciseChange) => (c.before ? c.value / c.before - 1 : 0);

  const musclesBefore = new Map(muscleSets(between(all, prev.start, prev.end), muscleOf).map((m) => [m.muscle, m.sets]));
  const biggest = inside
    .map((workout) => ({ workout, volume: workoutVolume(workout) }))
    .reduce<Report['biggest']>((a, b) => (b.volume > (a?.volume ?? 0) ? b : a), null);

  // semaines du mois : celles qui commencent dedans ; la semaine en cours compte seulement si l'objectif est déjà atteint
  const goalWeeks = { reached: 0, total: 0 };
  const first = Math.min(...all.map((w) => new Date(w.started_at).getTime()));
  for (let d = weekStart(addDays(period.start, 6)); d < period.end && d <= now; d = addDays(d, 7)) {
    if (addDays(d, 7).getTime() <= first) continue; // avant sa toute première séance
    const reached = statsFor(all, d, addDays(d, 7)).workouts >= goal;
    if (reached) goalWeeks.reached += 1;
    if (reached || addDays(d, 7) <= now) goalWeeks.total += 1;
  }

  return {
    period,
    current: now < period.end,
    stats: statsFor(inside, period.start, period.end),
    before: statsFor(all, prev.start, prev.end),
    records: records.sort((a, b) => gain(b) - gain(a)),
    changes: changes.sort((a, b) => gain(b) - gain(a)),
    firstTimes: past.length ? firstTimes : 0,
    muscles: muscleSets(inside, muscleOf).map((m) => ({ ...m, before: musclesBefore.get(m.muscle) ?? 0 })),
    biggest,
    goalWeeks,
    hasHistory: past.length > 0,
  };
}

/** Totaux des `count` dernières périodes jusqu'à `offset`, pour la courbe. */
export function trend(all: LoggedWorkout[], kind: ReportKind, now: Date, offset: number, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const p = periodAt(kind, now, offset - (count - 1 - i));
    return { start: p.start, stats: statsFor(all, p.start, p.end) };
  });
}
