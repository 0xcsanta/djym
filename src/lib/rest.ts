/**
 * Repos après chaque série. Un exercice a son repos (`restSeconds`), et une série peut avoir le sien (`rest`) :
 * 1 min après la première, 15 s après la deuxième…
 */
type RestSet = { rest?: number | null };
type Exercise<S extends RestSet> = { restSeconds: number; sets: S[] };

export const restAfter = (ex: { restSeconds: number }, set: RestSet) => set.rest ?? ex.restSeconds;

/** Les séries n'ont pas toutes le même repos. */
export const mixedRest = <S extends RestSet>(ex: Exercise<S>) => new Set(ex.sets.map((s) => restAfter(ex, s))).size > 1;

/** Séries suivies d'un repos : une dégressive s'enchaîne juste après la précédente. */
export const hasRest = (sets: { type: string }[], index: number) => sets[index + 1]?.type !== 'drop';

/** Change le repos après une série, ou après toutes si `index` est null. */
export function withRest<S extends RestSet, E extends Exercise<S>>(ex: E, index: number | null, seconds: number): E {
  if (index === null) return { ...ex, restSeconds: seconds, sets: ex.sets.map((s) => ({ ...s, rest: null })) };
  return { ...ex, sets: ex.sets.map((s, i) => (i === index ? { ...s, rest: seconds === ex.restSeconds ? null : seconds } : s)) };
}
