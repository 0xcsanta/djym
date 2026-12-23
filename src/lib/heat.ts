/** Couleurs du mannequin : blanc si le muscle n'a pas travaillé, rouge pastel un peu, rouge fluo beaucoup. */
import { zoneSets, type Load } from '@/lib/muscle-load';
import type { Heat } from '@/lib/body-scene';
import type { LibraryExercise } from '@/lib/exercises';
import type { Zone } from '@/lib/zones';

/** Séries par semaine à partir desquelles un muscle est au maximum. Les petits muscles saturent plus vite. */
const FULL: Partial<Record<Zone, number>> = {
  chest: 14, back: 16, quadriceps: 14, hamstrings: 10, glutes: 12, abs: 10, calves: 10, biceps: 12, triceps: 12,
  front_shoulder: 10, side_shoulder: 10, rear_shoulder: 8,
};
const FULL_SMALL = 8;

const STOPS: [number, [number, number, number]][] = [
  [0, [217, 218, 214]],
  [0.12, [255, 200, 196]],
  [0.5, [255, 128, 126]],
  [1, [255, 32, 58]],
];

const CHARGE: typeof STOPS = [
  [0, [30, 58, 40]],
  [0.98, [46, 125, 72]],
  [1, [92, 219, 132]],
];

export const heatColor = (v: number) => blend(STOPS, v);
/** Muscle qui se recharge : vert sombre, puis vert clair une fois prêt. */
export const chargeColor = (v: number) => blend(CHARGE, v);

function blend(stops: typeof STOPS, v: number): string {
  const x = Math.min(1, Math.max(0, v));
  const i = Math.max(1, stops.findIndex(([at]) => x <= at));
  const [a, from] = stops[i - 1];
  const [b, to] = stops[i];
  const k = (x - a) / (b - a);
  return `rgb(${from.map((c, j) => Math.round(c + (to[j] - c) * k)).join(', ')})`;
}

export type ZoneWork = { zone: Zone; sets: number; heat: number };

/**
 * Travail de chaque zone sur ces séances (1 série pour le muscle visé, une demie pour ceux qui aident).
 * Sur plusieurs semaines, `weeks` donne la moyenne par semaine.
 */
export function zoneWork(loads: Load[], library: LibraryExercise[], from: number, to = Infinity, weeks = 1): ZoneWork[] {
  const inside = loads.filter((w) => w.endedAt >= from && w.endedAt < to);
  return [...zoneSets(inside, library).entries()]
    .filter(([, sets]) => sets > 0)
    .map(([zone, total]) => ({ zone, sets: total / weeks }))
    .map(({ zone, sets }) => ({ zone, sets, heat: Math.min(1, sets / (FULL[zone] ?? FULL_SMALL)) }))
    .sort((a, b) => b.sets - a.sets);
}

export const toHeat = (work: ZoneWork[]): Heat => Object.fromEntries(work.map((w) => [w.zone, w.heat]));
