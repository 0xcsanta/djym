/**
 * Faute de frappe probable dans une série : « 800 » au lieu de « 80 ». On demande confirmation, sans bloquer.
 * Au-delà d'un maximum impossible, la série est refusée.
 */
import type { Tracking } from '@/lib/exercises';
import { parseNumber } from '@/lib/workout-math';
import type { Field, Values } from '@/lib/workout-store';

export type Doubt = {
  field: Field;
  value: number;
  /** le plus haut connu, quand c'est lui qui rend le chiffre surprenant */
  best: number | null;
  /** renseigné : chiffre impossible, à corriger */
  max: number | null;
};

/** Ce qui a déjà été fait sur cet exercice : avant (historique) et depuis le début de la séance. */
export type Seen = { bestWeight: number | null; bestReps: number | null; doneWeight: number; doneReps: number };

const MAX: Record<Field, number> = { weight: 2000, reps: 1000, seconds: 86400, km: 1000, minutes: 1440 };
/** au-delà, on demande : valeurs rares, mais possibles */
const ODD: Record<Field, number> = { weight: 300, reps: 100, seconds: 3600, km: 200, minutes: 600 };
const USED: Record<Tracking, Field[]> = {
  weight_reps: ['weight', 'reps'],
  reps: ['reps'],
  duration: ['seconds'],
  distance_duration: ['km', 'minutes'],
};

/** La question vient de s'afficher : un double appui ne doit pas y répondre « oui » avant qu'on l'ait lue. */
export const justAsked = (at: number) => Date.now() - at < 600;
export const askedNow = () => Date.now();

export function doubtOf(values: Values, tracking: Tracking, seen: Seen): Doubt | null {
  for (const field of USED[tracking]) {
    const value = parseNumber(values[field]);
    if (value === null) continue;
    if (value > MAX[field]) return { field, value, best: null, max: MAX[field] };
    let limit = ODD[field];
    let best: number | null = null;
    if (field === 'weight') {
      best = seen.bestWeight;
      // deux fois le record, avec de la marge pour les petites charges
      if (best !== null) limit = Math.max(best * 2, best + 40);
      // déjà fait ou déjà confirmé dans cette séance : on ne redemande pas à chaque série
      limit = Math.max(limit, seen.doneWeight * 1.25);
    } else if (field === 'reps') limit = Math.max(limit, (seen.bestReps ?? 0) * 1.5, seen.doneReps * 1.25);
    if (value > limit) return { field, value, best, max: null };
  }
  return null;
}
