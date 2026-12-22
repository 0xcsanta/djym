/** Pendant la séance, un seul exercice est ouvert à la fois : lequel, et lequel ensuite. */
import type { WorkoutExercise } from '@/lib/workout-store';

const left = (ex: WorkoutExercise) => ex.sets.some((s) => !s.done);

/** Premier exercice qui a encore une série à faire. Null quand tout est fait. */
export function firstToDo(list: WorkoutExercise[]): string | null {
  return list.find(left)?.id ?? null;
}

/**
 * Exercice à ouvrir après avoir validé une série de `exId`.
 * Superset ou circuit : le suivant du groupe qui a encore une série. Sinon on finit l'exercice, puis on
 * descend dans la liste, et on revient à ceux qu'on a sautés.
 */
export function focusAfter(list: WorkoutExercise[], exId: string, setId: string): string | null {
  const at = list.findIndex((e) => e.id === exId);
  const ex = list[at];
  if (!ex) return firstToDo(list);
  // dégressive : la baisse de charge se fait tout de suite, même dans un superset
  const next = ex.sets[ex.sets.findIndex((s) => s.id === setId) + 1];
  if (next?.type === 'drop' && !next.done) return exId;

  const group = ex.superset ? list.filter((e) => e.superset === ex.superset) : [ex];
  const from = group.indexOf(ex);
  for (let k = 1; k <= group.length; k += 1) {
    const e = group[(from + k) % group.length];
    if (left(e)) return e.id;
  }
  return list.slice(at + 1).find(left)?.id ?? firstToDo(list);
}
