/**
 * Récupération par muscle et équilibre entre muscles opposés, d'après les séances notées.
 * Ce sont des estimations à partir de durées moyennes, pas des mesures du corps.
 */
import type { LoggedWorkout } from '@/lib/feed';
import type { LibraryExercise } from '@/lib/exercises';
import { patternOf } from '@/lib/exercise-guides';
import { helperZones, isCompoundExercise, zoneOf, type Zone } from '@/lib/zones';

const HOUR = 3600 * 1000;

/** Séance réduite à ce qui compte ici : quand, et combien de séries de travail par exercice. */
export type Load = { id: string; endedAt: number; exercises: { exerciseId: string; sets: number }[] };

export function toLoads(list: LoggedWorkout[]): Load[] {
  return list.map((w) => ({
    id: w.id,
    endedAt: new Date(w.ended_at).getTime(),
    exercises: w.workout_exercises.map((e) => ({
      exerciseId: e.exercise_id,
      sets: e.sets.filter((s) => s.set_type !== 'warmup').length,
    })),
  }));
}

/** Séances terminées mais pas encore envoyées (hors ligne) : mêmes informations, lues dans la file d'attente. */
export function pendingLoads(pending: { userId: string; payload: Record<string, unknown> }[], userId: string): Load[] {
  return pending
    .filter((p) => p.userId === userId)
    .map(({ payload }) => {
      const exercises = (payload.exercises ?? []) as { exercise_id: string; sets: { set_type: string }[] }[];
      return {
        id: String(payload.id),
        endedAt: new Date(String(payload.ended_at)).getTime(),
        exercises: exercises.map((e) => ({
          exerciseId: e.exercise_id,
          sets: e.sets.filter((s) => s.set_type !== 'warmup').length,
        })),
      };
    });
}

/** Repos conseillé avant de retravailler un muscle : 2 jours en isolation, 3 pour un mouvement de base. */
const HOURS = { isolation: 48, compound: 72, heavy: 96 } as const;
/** En dessous, on considère que le muscle n'a pas vraiment été fatigué. */
const MIN_SETS = 2;

function hoursFor(ex: LibraryExercise): number {
  const p = patternOf(ex);
  // les soulevés de terre sollicitent tout le corps : récupération plus longue
  if (p === 'deadlift') return HOURS.heavy;
  return isCompoundExercise(ex) ? HOURS.compound : HOURS.isolation;
}

export type Recovery = {
  zone: Zone;
  /** fin de la séance qui l'a fatigué */
  since: number;
  readyAt: number;
};

/** Repos déjà pris, de 0 (fin de séance) à 1 (prêt). */
export const charge = (r: Recovery, now: number): number =>
  Math.min(1, Math.max(0, (now - r.since) / Math.max(1, r.readyAt - r.since)));

/** Zones travaillées ces derniers jours et moment où elles devraient être prêtes, les plus fatiguées d'abord. */
export function recovery(loads: Load[], library: LibraryExercise[]): Recovery[] {
  const byId = new Map(library.map((e) => [e.id, e]));
  const ready = new Map<Zone, Recovery>();
  for (const w of loads) {
    // séries par zone et repos le plus long demandé par ses exercices
    const zones = new Map<Zone, { sets: number; hours: number }>();
    const add = (zone: Zone, sets: number, hours: number) => {
      const cur = zones.get(zone) ?? { sets: 0, hours: 0 };
      zones.set(zone, { sets: cur.sets + sets, hours: Math.max(cur.hours, hours) });
    };
    for (const e of w.exercises) {
      const ex = byId.get(e.exerciseId);
      if (!ex || !e.sets) continue;
      const main = zoneOf(ex);
      if (main) add(main, e.sets, hoursFor(ex));
      // les muscles qui aident travaillent environ moitié moins
      for (const z of helperZones(ex)) add(z, e.sets / 2, HOURS.isolation);
    }
    for (const [zone, { sets, hours }] of zones) {
      const readyAt = w.endedAt + hours * HOUR;
      if (sets >= MIN_SETS && readyAt > (ready.get(zone)?.readyAt ?? 0)) ready.set(zone, { zone, since: w.endedAt, readyAt });
    }
  }
  return [...ready.values()].sort((a, b) => b.readyAt - a.readyAt);
}

// --- équilibre ----------------------------------------------------------------------------------

/** Muscles opposés à développer au même rythme. */
const PAIRS: [Zone, Zone][] = [
  ['chest', 'back'],
  ['front_shoulder', 'rear_shoulder'],
  ['quadriceps', 'hamstrings'],
];
export const BALANCE_WEEKS = 4;
/** Pas de remarque avant assez de recul : 4 séances et 3 séries par semaine du côté le plus travaillé. */
const MIN_WORKOUTS = 4;
const MIN_STRONG = 12;
const MAX_RATIO = 2;

export type Imbalance = { strong: Zone; weak: Zone; strongSets: number; weakSets: number };

/** Séries par zone : 1 pour le muscle principal, une demie pour ceux qui aident. */
export function zoneSets(loads: Load[], library: LibraryExercise[]): Map<Zone, number> {
  const byId = new Map(library.map((e) => [e.id, e]));
  const out = new Map<Zone, number>();
  for (const w of loads)
    for (const e of w.exercises) {
      const ex = byId.get(e.exerciseId);
      if (!ex) continue;
      const main = zoneOf(ex);
      if (main) out.set(main, (out.get(main) ?? 0) + e.sets);
      for (const z of helperZones(ex)) out.set(z, (out.get(z) ?? 0) + e.sets / 2);
    }
  return out;
}

/** Le plus gros écart entre deux muscles opposés sur les 4 dernières semaines, ou null si tout va bien. */
export function imbalance(loads: Load[], library: LibraryExercise[], now: number): Imbalance | null {
  const recent = loads.filter((w) => w.endedAt >= now - BALANCE_WEEKS * 7 * 24 * HOUR);
  if (recent.length < MIN_WORKOUTS) return null;
  const sets = zoneSets(recent, library);
  let worst: (Imbalance & { ratio: number }) | null = null;
  for (const [a, b] of PAIRS) {
    const [strong, weak] = (sets.get(a) ?? 0) >= (sets.get(b) ?? 0) ? [a, b] : [b, a];
    const strongSets = sets.get(strong) ?? 0;
    const weakSets = sets.get(weak) ?? 0;
    const ratio = strongSets / Math.max(1, weakSets);
    if (strongSets >= MIN_STRONG && ratio >= MAX_RATIO && (!worst || ratio > worst.ratio))
      worst = { strong, weak, strongSets: Math.round(strongSets), weakSets: Math.round(weakSets), ratio };
  }
  return worst;
}
