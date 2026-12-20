/**
 * Supersets et circuits : des exercices qui se suivent et portent le même numéro de groupe
 * s'enchaînent sans repos. 2 exercices = superset, 3 ou plus = circuit.
 * Le repos n'est lancé qu'après le dernier exercice du groupe.
 */

type Groupable = { superset?: number | null };

export type SupersetInfo = {
  /** numéro du groupe (1, 2, …), dans l'ordre d'apparition */
  group: number;
  /** lettre affichée : A, B, C… */
  letter: string;
  size: number;
  first: boolean;
  last: boolean;
  color: string;
};

/** Couleurs des groupes (la première est remplacée par la couleur du thème). */
const COLORS = ['#FF8A3D', '#3DD68C', '#C77DFF', '#FF5C8A', '#3DC8FF'];

/** Remet les groupes au propre : un groupe = une suite d'au moins 2 exercices, numérotés 1, 2, 3… */
export function normalizeSupersets<T extends Groupable>(list: T[]): T[] {
  const out = list.map((x) => ({ ...x }));
  let next = 1;
  let i = 0;
  while (i < out.length) {
    const g = out[i].superset ?? null;
    let j = i + 1;
    while (g !== null && j < out.length && (out[j].superset ?? null) === g) j += 1;
    const id = g !== null && j - i >= 2 ? next++ : null;
    for (let k = i; k < j; k += 1) out[k].superset = id;
    i = j;
  }
  return out;
}

/** Relie l'exercice à l'index donné avec le suivant (rejoint un groupe existant si besoin). */
export function linkWithNext<T extends Groupable>(list: T[], index: number): T[] {
  if (index < 0 || index >= list.length - 1) return list;
  const out = list.map((x) => ({ ...x }));
  const a = out[index].superset ?? null;
  const b = out[index + 1].superset ?? null;
  const fresh = Math.max(0, ...out.map((x) => x.superset ?? 0)) + 1;
  const g = a ?? b ?? fresh;
  // deux groupes collés : on les fusionne
  if (a !== null && b !== null && a !== b) for (const x of out) if (x.superset === b) x.superset = a;
  out[index].superset = g;
  out[index + 1].superset = g;
  return normalizeSupersets(out);
}

/** Sort l'exercice de son groupe. Au milieu d'un circuit, le groupe est coupé en deux. */
export function unlinkSuperset<T extends Groupable>(list: T[], index: number): T[] {
  if (!list[index]?.superset) return list;
  const out = list.map((x) => ({ ...x }));
  const g = out[index].superset;
  out[index].superset = null;
  // la partie après l'exercice retiré devient un groupe à part
  const fresh = Math.max(0, ...out.map((x) => x.superset ?? 0)) + 1;
  for (let k = index + 1; k < out.length && out[k].superset === g; k += 1) out[k].superset = fresh;
  return normalizeSupersets(out);
}

/** Infos d'affichage pour chaque exercice de la liste (null hors groupe). */
export function supersetInfo<T extends Groupable>(list: T[], primary: string): (SupersetInfo | null)[] {
  const clean = normalizeSupersets(list);
  const sizes = new Map<number, number>();
  for (const x of clean) if (x.superset) sizes.set(x.superset, (sizes.get(x.superset) ?? 0) + 1);
  return clean.map((x, i) => {
    const g = x.superset;
    if (!g) return null;
    return {
      group: g,
      letter: String.fromCharCode(64 + ((g - 1) % 26) + 1),
      size: sizes.get(g) ?? 0,
      first: clean[i - 1]?.superset !== g,
      last: clean[i + 1]?.superset !== g,
      color: g === 1 ? primary : COLORS[(g - 2) % COLORS.length],
    };
  });
}

/** Vrai si l'exercice fait partie d'un groupe et n'en est pas le dernier : pas de repos après lui. */
export function chainsToNext<T extends Groupable>(list: T[], index: number): boolean {
  const g = list[index]?.superset;
  return !!g && list[index + 1]?.superset === g && list.filter((x) => x.superset === g).length >= 2;
}
