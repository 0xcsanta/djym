/** Séance laissée ouverte : depuis quand plus rien n'a été validé, et à quelle heure elle s'est vraiment arrêtée. */
import type { ActiveWorkout } from '@/lib/workout-store';

/** Au-delà, on demande si la séance est finie. */
export const FORGOTTEN_MS = 2 * 3600_000;
/** Au-delà, l'écran peut de nouveau s'éteindre : téléphone posé, séance oubliée. */
export const AWAKE_MS = 30 * 60_000;

/** Heure de la dernière série validée. Null si aucune. */
export function lastSetAt(w: ActiveWorkout): string | null {
  let last: string | null = null;
  for (const ex of w.exercises)
    for (const s of ex.sets) if (s.done && s.completedAt && (!last || Date.parse(s.completedAt) > Date.parse(last))) last = s.completedAt;
  return last;
}

/** Temps écoulé (ms) depuis la dernière série, le lancement ou le dernier « Continuer ». */
export function idleMs(w: ActiveWorkout, now: number): number {
  const marks = [w.startedAt, w.keptAt, lastSetAt(w)].flatMap((d) => (d ? [Date.parse(d)] : []));
  return Math.max(0, now - Math.max(...marks));
}
