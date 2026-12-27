/**
 * De la silhouette découpée sur la photo aux largeurs du corps, puis aux tours estimés (poitrine, taille, cuisse, bras).
 * Calculs purs (ni réseau, ni affichage).
 *
 * L'échelle vient de la taille de la personne : du haut du crâne aux chevilles, on sait combien de centimètres
 * représente chaque pixel. Toutes les largeurs sont gardées en part de la taille (0,1 = 10 % de la taille).
 */
import type { Sex } from '@/lib/account';
import type { Landmark } from '@/lib/morpho-measure';

/** Pour chaque pixel, la probabilité (0 à 1) que ce soit la personne. */
export type Mask = { data: Float32Array; width: number; height: number };

export const GIRTHS = ['chest', 'waist', 'thigh', 'arm'] as const;
export type Girth = (typeof GIRTHS)[number];
/** De face : largeurs. */
export type Widths = Partial<Record<Girth, number>>;
/** De profil : épaisseurs. Le bras n'en a pas besoin, il est presque rond. */
export type Depths = Partial<Record<Exclude<Girth, 'arm'>, number>>;

type Spot = { x: number; y: number };
const mid = (a: Spot, b: Spot): Spot => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Hauteur de la cheville (l'os) : 4 % de la taille, presque pareil chez tout le monde (ANSUR II, 6 068 personnes). */
const ANKLE = 0.04;
/** Hauteur de chaque mesure depuis le sol, en part de la taille (mêmes repères qu'au mètre, ANSUR II). */
const LEVEL = { chest: 0.73, waist: 0.6, thigh: 0.455 };
/** bras décollés trop bas pour voir la poitrine à la bonne hauteur : on descend, mais pas plus bas que ça */
const CHEST_LOWEST = 0.68;
const STEP = 0.01;
/** de profil : saut d'épaisseur qui trahit un bras, et épaisseur au-delà de laquelle ce n'est plus un buste (en part de la taille) */
const ARM_JUMP = 0.008;
const THICKEST = 0.24;

type Frame = {
  mask: Mask;
  /** taille de la personne, en pixels */
  size: number;
  floor: number;
  at: (i: number) => Spot;
};

const inside = (m: Mask, x: number, y: number) => {
  const px = Math.round(x);
  const py = Math.round(y);
  return px >= 0 && py >= 0 && px < m.width && py < m.height ? m.data[py * m.width + px] : 0;
};

/** Distance du point au bord du corps dans une direction (vecteur de longueur 1), ou null si le bord n'est pas trouvé avant `max`. */
function edge(m: Mask, from: Spot, dx: number, dy: number, max: number): number | null {
  let before = inside(m, from.x, from.y);
  if (before < 0.5) return null;
  for (let d = 1; d <= max; d++) {
    const now = inside(m, from.x + dx * d, from.y + dy * d);
    // bord placé entre deux pixels, là où la probabilité passe par la moitié
    if (now < 0.5) return d - 1 + (before - 0.5) / (before - now);
    before = now;
  }
  return null;
}

/** Repère de la photo : haut du crâne, sol, échelle. Les points sont ceux du détecteur, sur la même image que le masque. */
export function frameOf(mask: Mask, points: Landmark[]): Frame | null {
  const at = (i: number): Spot => ({ x: points[i].x * mask.width, y: points[i].y * mask.height });
  const nose = at(0);
  const shoulders = mid(at(11), at(12));
  const ankles = mid(at(27), at(28));
  const neck = shoulders.y - nose.y;
  if (neck <= 0) return null;
  // une mèche ne compte pas : il faut une rangée assez large
  const reach = Math.round(neck * 0.7);
  for (let y = 0; y < nose.y; y++) {
    let count = 0;
    for (let x = Math.round(nose.x) - reach; x <= nose.x + reach; x++) if (inside(mask, x, y) > 0.5) count++;
    if (count < neck * 0.25) continue;
    // tête coupée par le bord de l'image
    if (y < 2) return null;
    const size = (ankles.y - y) / (1 - ANKLE);
    return { mask, size, floor: y + size, at };
  }
  return null;
}

/** Longueur épaules-chevilles (buste + cuisse + tibia, comme dans les proportions) en part de la taille. */
export function tallOf({ at, size }: Frame): number {
  const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
  const leg = (o: 0 | 1) => gap(at(23 + o), at(25 + o)) + gap(at(25 + o), at(27 + o));
  return (gap(mid(at(11), at(12)), mid(at(23), at(24))) + (leg(0) + leg(1)) / 2) / size;
}

const row = (f: Frame, level: number) => f.floor - level * f.size;
/** x sur la ligne a-b, à la hauteur y (prolongée si besoin). */
const xAt = (a: Spot, b: Spot, y: number) => (Math.abs(b.y - a.y) < 1 ? a.x : a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y));

/** Largeur du corps à cette hauteur, ou null si un bras colle au corps. */
function across(f: Frame, level: number, max: number, blocked?: (y: number) => [number, number]): number | null {
  const y = row(f, level);
  const x = xAt(mid(f.at(11), f.at(12)), mid(f.at(23), f.at(24)), y);
  const left = edge(f.mask, { x, y }, -1, 0, max * f.size);
  const right = edge(f.mask, { x, y }, 1, 0, max * f.size);
  if (left === null || right === null) return null;
  if (blocked) {
    const [from, to] = blocked(y);
    if (x - left < from || x + right > to) return null;
  }
  return (left + right) / f.size;
}

/** Médiane de quelques rangées autour de la bonne hauteur ; il en faut au moins la moitié. */
function steady(read: (level: number) => number | null, level: number): number | null {
  const found = [-2, -1, 0, 1, 2].map((i) => read(level + (i * STEP) / 2)).filter((v): v is number => v !== null);
  return found.length >= 3 ? median(found) : null;
}

function chest(read: (level: number) => number | null): number | null {
  for (let level = LEVEL.chest; level >= CHEST_LOWEST - 1e-9; level -= STEP) {
    const v = steady(read, level);
    if (v !== null) return v;
  }
  return null;
}

const clean = <T extends object>(values: Record<string, number | null>) =>
  Object.fromEntries(Object.entries(values).filter(([, v]) => v !== null)) as T;

export function frontWidths(f: Frame): Widths {
  const { at, mask, size } = f;
  // au-delà de l'axe du bras, ce n'est plus le buste
  const armAt = (o: 0 | 1, y: number) => {
    const [s, e, w] = [at(11 + o), at(13 + o), at(15 + o)];
    return y < e.y ? xAt(s, e, y) : xAt(e, w, Math.min(y, w.y));
  };
  const blocked = (y: number): [number, number] => {
    const xs = [armAt(0, y), armAt(1, y)];
    return [Math.min(...xs), Math.max(...xs)];
  };
  const torso = (level: number) => across(f, level, 0.17, blocked);

  const thigh = (o: 0 | 1) => (level: number) => {
    const y = row(f, level);
    const x = xAt(at(23 + o), at(25 + o), y);
    const other = xAt(at(24 - o), at(26 - o), y);
    const out = Math.sign(x - other) || 1;
    const outer = edge(mask, { x, y }, out, 0, 0.09 * size);
    // les cuisses se touchent en haut : la limite est alors au milieu
    const half = Math.abs(x - other) / 2;
    const inner = Math.min(edge(mask, { x, y }, -out, 0, half) ?? half, half);
    return outer === null ? null : (outer + inner) / size;
  };

  const arm = (o: 0 | 1) => {
    const [s, e] = [at(11 + o), at(13 + o)];
    const length = Math.hypot(e.x - s.x, e.y - s.y);
    if (!length) return null;
    const [nx, ny] = [-(e.y - s.y) / length, (e.x - s.x) / length];
    const found = [0.5, 0.55, 0.6, 0.65, 0.7].flatMap((k) => {
      const c = { x: s.x + (e.x - s.x) * k, y: s.y + (e.y - s.y) * k };
      const a = edge(mask, c, nx, ny, 0.06 * size);
      const b = edge(mask, c, -nx, -ny, 0.06 * size);
      return a === null || b === null ? [] : [(a + b) / size];
    });
    return found.length >= 3 ? median(found) : null;
  };

  const both = (a: number | null, b: number | null) => (a !== null && b !== null ? (a + b) / 2 : (a ?? b));
  return clean<Widths>({
    chest: chest(torso),
    waist: steady(torso, LEVEL.waist),
    thigh: both(steady(thigh(0), LEVEL.thigh), steady(thigh(1), LEVEL.thigh)),
    arm: both(arm(0), arm(1)),
  });
}

/** De profil, bras tendus devant : rien ne cache le buste. */
export function sideDepths(f: Frame): Depths {
  const { at, mask, size } = f;
  const torso = (level: number) => across(f, level, 0.17);
  const thigh = (level: number) => {
    const y = row(f, level);
    const x = xAt(mid(at(23), at(24)), mid(at(25), at(26)), y);
    const a = edge(mask, { x, y }, -1, 0, 0.12 * size);
    const b = edge(mask, { x, y }, 1, 0, 0.12 * size);
    return a === null || b === null ? null : (a + b) / size;
  };
  // du bas des côtes vers les aisselles, jusqu'à la hauteur voulue : l'épaisseur change peu d'une rangée à l'autre, et un
  // saut veut dire qu'on a atteint les bras
  let ribs: number | null = null;
  for (let level = CHEST_LOWEST; level <= LEVEL.chest + 1e-9; level += STEP / 2) {
    const v = torso(level);
    if (v === null || (ribs !== null && v > ribs + ARM_JUMP)) break;
    ribs = v;
  }
  return clean<Depths>({ chest: ribs !== null && ribs < THICKEST ? ribs : null, waist: steady(torso, LEVEL.waist), thigh: steady(thigh, LEVEL.thigh) });
}

/** Valeur du milieu de plusieurs essais, mesure par mesure ; il faut l'avoir vue dans au moins la moitié. */
export function middle<T extends Widths | Depths>(all: T[]): T {
  const out: Widths = {};
  for (const g of GIRTHS) {
    const values = all.map((w) => (w as Widths)[g]).filter((v): v is number => v !== undefined);
    if (values.length && values.length * 2 >= all.length) out[g] = median(values);
  }
  return out as T;
}

// ---------------------------------------------------------------------------
// Tours
// ---------------------------------------------------------------------------

type Sexed<T> = Record<'male' | 'female', T>;

/** tour = largeur × w + épaisseur × d + poids × kg + taille × cm + base (tout en cm et en kg) */
type Line = { w: number; d: number; kg: number; cm: number; base: number };
/**
 * Taille : formules calculées sur l'enquête ANSUR II (4 082 hommes et 1 986 femmes mesurés au mètre, domaine public), en
 * ajoutant exprès 1,5 cm d'erreur aux largeurs : une photo se trompe d'à peu près ça, donc la formule s'y fie moins et
 * s'appuie aussi sur le poids quand il est connu. Écart type dans ce calcul : 3 cm avec le poids, 4 cm sans.
 * Ce sont des militaires : à revérifier sur de vraies photos de personnes mesurées.
 */
const WAIST: Sexed<{ weighed: Line; alone: Line }> = {
  male: { weighed: { w: 0.961, d: 0.927, kg: 0.347, cm: -0.189, base: 44.183 }, alone: { w: 1.538, d: 1.452, kg: 0, cm: 0, base: 9.357 } },
  female: { weighed: { w: 1.15, d: 0.844, kg: 0.352, cm: -0.184, base: 39.626 }, alone: { w: 1.573, d: 1.277, kg: 0, cm: 0, base: 11.649 } },
};
/**
 * Poitrine et cuisse : ANSUR n'a pas ces largeurs telles qu'on les voit sur une photo (dorsaux compris). On part donc d'une
 * ellipse × `shape` (relevé sur 7 corps en 3D MakeHuman), mélangée au tour attendu d'après le poids et la taille (ANSUR II).
 * `photo` : part donnée à la photo, d'autant plus petite que son erreur attendue dépasse celle du poids.
 */
type Blend = { shape: number; photo: number; kg: number; cm: number; base: number };
const BLENDS: Record<'chest' | 'thigh', Sexed<Blend>> = {
  chest: {
    male: { shape: 1.07, photo: 0.44, kg: 0.623, cm: -0.291, base: 103.643 },
    female: { shape: 1.11, photo: 0.59, kg: 0.727, cm: -0.329, base: 99.034 },
  },
  thigh: {
    male: { shape: 1, photo: 0.33, kg: 0.413, cm: -0.184, base: 59.474 },
    female: { shape: 1, photo: 0.33, kg: 0.514, cm: -0.194, base: 58.401 },
  },
};

/** Tour d'une ellipse (formule de Ramanujan). */
const ellipse = (w: number, d: number) => {
  const [a, b] = [w / 2, d / 2];
  return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
};

export type Person = { heightCm: number; weightKg: number | null; sex: Sex | null | undefined };

/** Tours estimés, en cm. Sans photo de profil, seul le bras peut être estimé. */
export function girthsOf(widths: Widths | null, depths: Depths | null, { heightCm, weightKg, sex }: Person): Partial<Record<Girth, number>> {
  const out: Partial<Record<Girth, number>> = {};
  const sexes: ('male' | 'female')[] = sex === 'male' || sex === 'female' ? [sex] : ['male', 'female'];
  const mean = (f: (s: 'male' | 'female') => number) => sexes.reduce((sum, s) => sum + f(s), 0) / sexes.length;
  for (const g of ['chest', 'waist', 'thigh'] as const) {
    const [w, d] = [(widths?.[g] ?? 0) * heightCm, (depths?.[g] ?? 0) * heightCm];
    if (!w || !d) continue;
    out[g] = mean((s) => {
      if (g === 'waist') {
        const line = WAIST[s][weightKg ? 'weighed' : 'alone'];
        return line.w * w + line.d * d + line.kg * (weightKg ?? 0) + line.cm * heightCm + line.base;
      }
      const { shape, photo, kg, cm, base } = BLENDS[g][s];
      const seen = shape * ellipse(w, d);
      return weightKg ? photo * seen + (1 - photo) * (kg * weightKg + cm * heightCm + base) : seen;
    });
  }
  if (widths?.arm) out.arm = Math.PI * widths.arm * heightCm;
  return out;
}
