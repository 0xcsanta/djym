/**
 * Des 33 points du corps trouvés par MediaPipe aux proportions, puis à « court / moyen / long ».
 * Calculs purs (ni réseau, ni affichage).
 */
import type { Sex } from '@/lib/account';
import { PHOTO_TRAITS, type Level, type PhotoTrait } from '@/lib/morpho-rules';
import { frameOf, frontWidths, middle, sideDepths, tallOf, type Depths, type Mask, type Widths } from '@/lib/silhouette';

/** x, y, z entre 0 et 1 (z : profondeur, à l'échelle de x) ; visibility entre 0 et 1. */
export type Landmark = { x: number; y: number; z: number; visibility?: number };

/** Un essai de détection : la photo dessinée dans un cadre, avec marge et parfois en miroir. */
export type Shot = {
  people: Landmark[][];
  width: number;
  height: number;
  pad: number;
  flip: boolean;
  /** silhouette découpée sur la même image ; absente si l'outil n'a pas pu se charger */
  mask?: Mask | null;
};

export type PoseError =
  | 'nobody' | 'many' | 'cropped' | 'hidden' | 'turned' | 'posture' | 'leaning' | 'armsClose' | 'tilted' | 'small' | 'unstable'
  | 'profile' | 'armsForward';

export type Ratios = Record<PhotoTrait, number>;

export const JOINTS = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'] as const;
export type Joint = (typeof JOINTS)[number];
export type Spot = [x: number, y: number];
/** Les points posés sur le corps, dans un cadre de 1000 de haut : de quoi redessiner la mesure sans garder la photo. */
export type Figure = { width: number; height: number; nose: Spot; left: Record<Joint, Spot>; right: Record<Joint, Spot> };
export type PoseMeasure = {
  ratios: Ratios;
  figure: Figure;
  /** longueur épaules-chevilles en part de la taille, d'après le haut du crâne ; null si on ne le voit pas bien */
  tall: number | null;
  /** largeurs de face, en part de la taille */
  widths: Widths | null;
};

type Point = { x: number; y: number; z: number; v: number };
type Side = { shoulder: Point; elbow: Point; wrist: Point; hip: Point; knee: Point; ankle: Point; heel: Point };
type Body = { nose: Point; left: Side; right: Side };

type Flat = { x: number; y: number };
type Limbs = Record<Joint, Flat>;

const dist = (a: Flat, b: Flat) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, v: Math.min(a.v, b.v) });
const half = (a: Flat, b: Flat): Flat => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const deg = (rad: number) => (rad * 180) / Math.PI;
export const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Angle en b, en degrés (180 = membre tendu). */
function angle(a: Point, b: Point, c: Point): number {
  const d = Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x);
  const x = Math.abs(deg(d)) % 360;
  return x > 180 ? 360 - x : x;
}

/** Points en pixels de la photo d'origine, marge et miroir annulés. */
function toBody(points: Landmark[], shot: Shot): Body {
  const w = shot.width / (1 + 2 * shot.pad);
  const h = shot.height / (1 + 2 * shot.pad);
  const at = (i: number): Point => {
    const p = points[i];
    const x = p.x * shot.width - w * shot.pad;
    return { x: shot.flip ? w - x : x, y: p.y * shot.height - h * shot.pad, z: p.z * shot.width, v: p.visibility ?? 0 };
  };
  const side = (o: 0 | 1): Side => ({
    shoulder: at(11 + o), elbow: at(13 + o), wrist: at(15 + o), hip: at(23 + o), knee: at(25 + o), ankle: at(27 + o), heel: at(29 + o),
  });
  // dans le miroir, la gauche et la droite sont échangées
  return { nose: at(0), left: side(shot.flip ? 1 : 0), right: side(shot.flip ? 0 : 1) };
}

const bodyHeight = (b: Body) => mid(b.left.ankle, b.right.ankle).y - b.nose.y;

function ratiosOf(b: { left: Limbs; right: Limbs }): Ratios {
  const both = (f: (s: Limbs) => number) => (f(b.left) + f(b.right)) / 2;
  const trunk = dist(half(b.left.shoulder, b.right.shoulder), half(b.left.hip, b.right.hip));
  const thigh = both((s) => dist(s.hip, s.knee));
  const shank = both((s) => dist(s.knee, s.ankle));
  const upper = both((s) => dist(s.shoulder, s.elbow));
  const fore = both((s) => dist(s.elbow, s.wrist));
  const total = trunk + thigh + shank;
  return {
    clavicles: dist(b.left.shoulder, b.right.shoulder) / total,
    torso: trunk / total,
    arms: (upper + fore) / total,
    forearms: fore / upper,
    femurs: thigh / trunk,
    tibias: shank / thigh,
  };
}

/** Vérifie que la photo permet une mesure honnête. Renvoie la première chose à corriger. */
function check(b: Body, frame: { width: number; height: number }, scale: number): PoseError | null {
  const sides = [b.left, b.right];
  const head = b.nose.y - 0.5 * (mid(b.left.shoulder, b.right.shoulder).y - b.nose.y);
  const lowest = Math.max(b.left.heel.y, b.right.heel.y, b.left.ankle.y, b.right.ankle.y);
  const xs = sides.flatMap((s) => [s.wrist.x, s.elbow.x, s.ankle.x]);
  if (head < 0 || lowest > frame.height * 0.995 || Math.min(...xs) < 0 || Math.max(...xs) > frame.width) return 'cropped';
  if (bodyHeight(b) * scale < 380) return 'small';
  if (sides.some((s) => [s.shoulder, s.elbow, s.wrist, s.hip, s.knee, s.ankle].some((p) => p.v < 0.6))) return 'hidden';

  const width = b.left.shoulder.x - b.right.shoulder.x; // positif quand la personne est de face
  const center = mid(b.left.shoulder, b.right.shoulder);
  if (width <= 0) return 'turned';
  if (Math.abs(b.left.shoulder.z - b.right.shoulder.z) > 0.45 * width || Math.abs(b.nose.x - center.x) > 0.3 * width) return 'turned';

  const hips = mid(b.left.hip, b.right.hip);
  const lean = deg(Math.atan2(Math.abs(center.x - hips.x), hips.y - center.y));
  const roll = deg(Math.atan2(Math.abs(b.left.shoulder.y - b.right.shoulder.y), width));
  if (lean > 7 || roll > 8) return 'tilted';

  // penché vers l'avant ou l'arrière (le téléphone, le plus souvent) : le buste paraît plus court et les épaules plus larges
  if (Math.abs(center.z - hips.z) > 0.4 * dist(center, hips)) return 'leaning';

  const uneven = (f: (s: Side) => number) => Math.abs(f(b.left) - f(b.right)) / ((f(b.left) + f(b.right)) / 2);
  for (const s of sides) {
    if (angle(s.hip, s.knee, s.ankle) < 166) return 'posture';
    if (angle(s.shoulder, s.elbow, s.wrist) < 152) return 'posture';
    // jambes écartées : au-delà de 14°, la cuisse paraît plus courte
    if (deg(Math.atan2(Math.abs(s.hip.x - s.ankle.x), s.ankle.y - s.hip.y)) > 14) return 'posture';
  }
  if (sides.some((s) => { const a = deg(Math.atan2(Math.abs(s.wrist.x - s.shoulder.x), s.wrist.y - s.shoulder.y)); return a < 2 || a > 50; }))
    return 'armsClose';
  if (uneven((s) => dist(s.hip, s.knee)) > 0.12 || uneven((s) => dist(s.knee, s.ankle)) > 0.12) return 'posture';
  if (uneven((s) => dist(s.shoulder, s.elbow)) > 0.15 || uneven((s) => dist(s.elbow, s.wrist)) > 0.15) return 'posture';
  return null;
}

/** De profil, bras tendus devant : la première chose à corriger. Un côté du corps cache l'autre, on juge le mieux vu. */
function checkSide(b: Body, frame: { width: number; height: number }, scale: number): PoseError | null {
  const head = b.nose.y - 0.5 * (mid(b.left.shoulder, b.right.shoulder).y - b.nose.y);
  const lowest = Math.max(b.left.heel.y, b.right.heel.y, b.left.ankle.y, b.right.ankle.y);
  if (head < 0 || lowest > frame.height * 0.995) return 'cropped';
  if (bodyHeight(b) * scale < 380) return 'small';
  const weakest = (s: Side) => Math.min(s.shoulder.v, s.hip.v, s.knee.v, s.ankle.v);
  const s = weakest(b.left) > weakest(b.right) ? b.left : b.right;
  if (weakest(s) < 0.6) return 'hidden';
  const shoulders = mid(b.left.shoulder, b.right.shoulder);
  const hips = mid(b.left.hip, b.right.hip);
  const trunk = dist(shoulders, hips);
  if (Math.abs(b.left.shoulder.x - b.right.shoulder.x) > 0.3 * trunk || Math.abs(b.left.hip.x - b.right.hip.x) > 0.25 * trunk) return 'profile';
  const reach = Math.abs(s.wrist.x - s.shoulder.x);
  if (reach < 0.5 * trunk || Math.abs(s.wrist.y - s.shoulder.y) > 0.45 * reach) return 'armsForward';
  if (deg(Math.atan2(Math.abs(shoulders.x - hips.x), hips.y - shoulders.y)) > 12) return 'tilted';
  if (angle(s.hip, s.knee, s.ankle) < 160) return 'posture';
  return null;
}

export type Box = { x: number; y: number; width: number; height: number };

/**
 * Cadre serré autour de la personne la plus grande, en pixels. Les moyennes ont été relevées sur des photos cadrées
 * ainsi ; de loin, sans ce recadrage, la mesure change trop d'un essai à l'autre.
 */
export function personBox(people: Landmark[][], size: { width: number; height: number }): Box | null {
  const boxes = people.map((points) => {
    const xs = points.map((p) => p.x * size.width);
    const ys = points.map((p) => p.y * size.height);
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  });
  const b = boxes.sort((p, q) => q.bottom - q.top - (p.bottom - p.top))[0];
  if (!b) return null;
  const h = b.bottom - b.top;
  const x = Math.max(0, Math.round(b.left - 0.15 * h));
  const y = Math.max(0, Math.round(b.top - 0.15 * h)); // le premier point est au niveau des yeux
  const width = Math.min(size.width, Math.round(b.right + 0.15 * h)) - x;
  const height = Math.min(size.height, Math.round(b.bottom + 0.08 * h)) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : null;
}

/** Une deuxième vraie personne, et pas la même détectée deux fois. */
function hasCompany(a: Body, b: Body): boolean {
  const size = bodyHeight(a);
  const apart = Math.abs(mid(a.left.hip, a.right.hip).x - mid(b.left.hip, b.right.hip).x);
  return bodyHeight(b) > 0.5 * size && apart > 0.15 * size;
}

// ---------------------------------------------------------------------------
// Guidage en direct, avant la photo
// ---------------------------------------------------------------------------

/** Inclinaison du téléphone, en degrés : vers l'avant ou l'arrière, et sur le côté. */
export type Tilt = { pitch: number; roll: number };
export type LiveHint =
  | 'level' | 'roll' | 'nobody' | 'many' | 'farther' | 'closer' | 'center' | 'raise' | 'lower'
  | 'hidden' | 'turned' | 'leaning' | 'posture' | 'armsClose' | 'tilted' | 'profile' | 'armsForward';
/** De face pour les longueurs et les largeurs, de profil pour l'épaisseur. */
export type View = 'front' | 'side';

/** Bras assez écartés pour voir le bord du buste jusqu'aux aisselles (angle avec la verticale, en degrés). */
const ARMS_OUT = 15;
const armsOut = (b: Body) =>
  [b.left, b.right].every((s) => deg(Math.atan2(Math.abs(s.wrist.x - s.shoulder.x), s.wrist.y - s.shoulder.y)) >= ARMS_OUT);

/** À 3 m, du nez aux chevilles, on occupe environ 40 % du grand côté de l'image ; à 2,3 m, la moitié. */
const TOO_CLOSE = 0.5;
const TOO_FAR = 0.28;
const MAX_TILT = 5;

/**
 * La première chose à corriger sur l'image de la caméra, ou null si la photo sera bonne.
 * `people` : la personne suivie en premier. On commence par le téléphone, puis la distance, puis la pose. `slack` : tolérance en plus une fois que c'est bon,
 * pour qu'un petit mouvement n'annule pas le compte à rebours.
 */
export function liveHint(
  people: Landmark[][],
  frame: { width: number; height: number },
  tilt: Tilt | null,
  slack: boolean,
  view: View = 'front',
): LiveHint | null {
  const extra = slack ? 1.3 : 1;
  if (tilt && Math.abs(tilt.pitch) > MAX_TILT * extra) return 'level';
  if (tilt && Math.abs(tilt.roll) > MAX_TILT * extra) return 'roll';
  if (!people.length) return 'nobody';
  const shot = { people, width: frame.width, height: frame.height, pad: 0, flip: false };
  const [b, ...others] = people.map((p) => toBody(p, shot));
  if (others.some((o) => hasCompany(b, o))) return 'many';

  const long = Math.max(frame.width, frame.height);
  const size = bodyHeight(b);
  if (size > TOO_CLOSE * long * (slack ? 1.05 : 1)) return 'farther';
  // la mesure a aussi besoin d'assez de pixels
  if (size < Math.max(TOO_FAR * long, 400) / (slack ? 1.05 : 1)) return 'closer';

  const hips = mid(b.left.hip, b.right.hip);
  if (hips.x < frame.width * 0.22 || hips.x > frame.width * 0.78) return 'center';

  // téléphone droit : le milieu de l'image est à la hauteur de l'objectif, qui doit être celle des hanches
  const offset = (hips.y - frame.height / 2) / size;
  if (tilt && Math.abs(offset) > 0.3 * extra) return offset > 0 ? 'lower' : 'raise';

  const problem = view === 'side' ? checkSide(b, frame, 1) : (check(b, frame, 1) ?? (armsOut(b) || slack ? null : 'armsClose'));
  if (problem === 'cropped') return tilt || Math.abs(offset) < 0.15 ? 'farther' : offset > 0 ? 'lower' : 'raise';
  if (problem === 'small') return 'closer';
  // ces trois-là ne sortent pas de check()
  return problem === 'nobody' || problem === 'many' || problem === 'unstable' ? null : problem;
}

/** Position médiane de chaque point, et le cadre à découper dans la photo (en pixels) pour l'afficher derrière. */
function figureOf(bodies: { body: Body; scale: number }[], photo: { width: number; height: number }): { figure: Figure; frame: Box } {
  const at = (pick: (b: Body) => Point): Spot => [
    median(bodies.map((b) => pick(b.body).x * b.scale)),
    median(bodies.map((b) => pick(b.body).y * b.scale)),
  ];
  const side = (key: 'left' | 'right') =>
    Object.fromEntries(JOINTS.map((j) => [j, at((b) => b[key][j])])) as Record<Joint, Spot>;
  const nose = at((b) => b.nose);
  const left = side('left');
  const right = side('right');

  const all = [...Object.values(left), ...Object.values(right)];
  const size = (left.ankle[1] + right.ankle[1]) / 2 - nose[1];
  const x = Math.max(0, Math.min(...all.map((p) => p[0])) - 0.09 * size);
  const y = Math.max(0, nose[1] - 0.17 * size);
  const width = Math.min(photo.width, Math.max(...all.map((p) => p[0])) + 0.09 * size) - x;
  const height = Math.min(photo.height, Math.max(left.ankle[1], right.ankle[1]) + 0.09 * size) - y;

  const k = 1000 / height;
  const place = ([px, py]: Spot): Spot => [Math.round((px - x) * k), Math.round((py - y) * k)];
  const placeAll = (s: Record<Joint, Spot>) => Object.fromEntries(JOINTS.map((j) => [j, place(s[j])])) as Record<Joint, Spot>;
  return {
    figure: { width: Math.round(width * k), height: 1000, nose: place(nose), left: placeAll(left), right: placeAll(right) },
    frame: { x, y, width, height },
  };
}

/** Écart maximal entre les essais (écart-type relatif) pour s'y fier. */
const MAX_SPREAD: Ratios = { clavicles: 0.045, torso: 0.035, arms: 0.03, forearms: 0.05, femurs: 0.06, tibias: 0.05 };

export function measurePose(
  shots: Shot[],
  photo: { width: number; height: number },
): { ok: true; measure: PoseMeasure; frame: Box } | { ok: false; error: PoseError } {
  const seen = sortOut(shots, photo, check);
  if (!seen.ok) return seen;
  const { bodies } = seen;

  const all = bodies.map((b) => ratiosOf(b.body));
  const ratios = {} as Ratios;
  for (const trait of PHOTO_TRAITS) {
    const values = all.map((r) => r[trait]);
    const m = median(values);
    const spread = Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / values.length) / m;
    if (!Number.isFinite(m) || spread > MAX_SPREAD[trait]) return { ok: false, error: 'unstable' };
    ratios[trait] = m;
  }
  const { figure, frame } = figureOf(bodies, photo);
  const cut = bodies.flatMap((b) => b.outline ?? []);
  const tall = cut.length >= 3 ? median(cut.map(tallOf)) : null;
  return { ok: true, measure: { ratios, figure, tall, widths: cut.length >= 3 ? middle(cut.map(frontWidths)) : null }, frame };
}

/** Photo de profil : les épaisseurs, en part de la taille. */
export function measureSide(shots: Shot[], photo: { width: number; height: number }): { ok: true; depths: Depths } | { ok: false; error: PoseError } {
  const seen = sortOut(shots, photo, checkSide);
  if (!seen.ok) return seen;
  const cut = seen.bodies.flatMap((b) => b.outline ?? []);
  const depths = cut.length >= 3 ? middle(cut.map(sideDepths)) : {};
  return Object.keys(depths).length ? { ok: true, depths } : { ok: false, error: 'unstable' };
}

type Tried = { body: Body; scale: number; outline: ReturnType<typeof frameOf> };

/** Trie les essais : une seule personne, bien placée dans la majorité d'entre eux. */
function sortOut(
  shots: Shot[],
  photo: { width: number; height: number },
  judge: typeof check,
): { ok: true; bodies: Tried[] } | { ok: false; error: PoseError } {
  const seen = shots.filter((s) => s.people.length > 0);
  if (seen.length < 4) return { ok: false, error: 'nobody' };

  const bodies = seen.map((shot) => {
    const all = shot.people.map((points) => ({ points, body: toBody(points, shot) })).sort((a, b) => bodyHeight(b.body) - bodyHeight(a.body));
    const [main, other] = all;
    const frame = { width: shot.width / (1 + 2 * shot.pad), height: shot.height / (1 + 2 * shot.pad) };
    return {
      body: main.body,
      crowd: !!other && hasCompany(main.body, other.body),
      frame,
      scale: photo.height / frame.height,
      outline: shot.mask ? frameOf(shot.mask, main.points) : null,
    };
  });
  if (bodies.filter((b) => b.crowd).length >= 2) return { ok: false, error: 'many' };

  // un défaut vu dans la majorité des essais est un vrai défaut de la photo
  const problems = bodies.map((b) => judge(b.body, b.frame, b.scale)).filter((e): e is PoseError => !!e);
  if (problems.length * 2 > bodies.length) {
    const count = (e: PoseError) => problems.filter((x) => x === e).length;
    return { ok: false, error: [...problems].sort((a, b) => count(b) - count(a))[0] };
  }

  return { ok: true, bodies };
}

/** Au-delà de cet écart entre deux prises, l'une des deux est mauvaise : on en refait une. */
const MAX_GAP: Ratios = { clavicles: 0.08, torso: 0.05, arms: 0.06, forearms: 0.1, femurs: 0.09, tibias: 0.09 };

/** Les prises donnent-elles la même chose ? Il suffit que `needed` d'entre elles s'accordent. */
export function agree(takes: PoseMeasure[], needed: number): boolean {
  if (takes.length < needed) return false;
  return PHOTO_TRAITS.every((trait) => {
    const values = takes.map((m) => m.ratios[trait]).sort((a, b) => a - b);
    // les plus proches entre elles, l'éventuelle prise ratée laissée de côté
    return values.some((v, i) => i + needed <= values.length && values[i + needed - 1] / v - 1 <= MAX_GAP[trait]);
  });
}

/**
 * Plusieurs prises en une seule mesure : la valeur du milieu, proportion par proportion. `best` : la prise la plus proche
 * du résultat, celle qu'on montre.
 */
export function combine(takes: PoseMeasure[]): { measure: PoseMeasure; best: number } {
  const ratios = Object.fromEntries(PHOTO_TRAITS.map((k) => [k, median(takes.map((m) => m.ratios[k]))])) as Ratios;
  const away = takes.map((m) => PHOTO_TRAITS.reduce((sum, k) => sum + Math.abs(m.ratios[k] / ratios[k] - 1), 0));
  const best = away.indexOf(Math.min(...away));
  const talls = takes.flatMap((m) => m.tall ?? []);
  const widths = takes.flatMap((m) => m.widths ?? []);
  return {
    best,
    measure: { ratios, figure: takes[best].figure, tall: talls.length ? median(talls) : null, widths: widths.length ? middle(widths) : null },
  };
}

const limbs = (side: Record<Joint, Spot>) =>
  Object.fromEntries(JOINTS.map((j) => [j, { x: side[j][0], y: side[j][1] }])) as Limbs;

/**
 * Points déplacés à la main. On applique le changement vu sur la photo montrée à la valeur retenue : ce qui n'a pas été
 * touché ne bouge pas.
 */
export function movePoints(ratios: Ratios, before: Figure, after: Figure): Ratios {
  const [was, now] = [before, after].map((f) => ratiosOf({ left: limbs(f.left), right: limbs(f.right) }));
  return Object.fromEntries(PHOTO_TRAITS.map((k) => [k, ratios[k] * (now[k] / was[k])])) as Ratios;
}

// ---------------------------------------------------------------------------
// Classement
// ---------------------------------------------------------------------------

type Norm = { male: number; female: number; sd: number; trust: number };

/**
 * Moyenne et dispersion de chaque proportion, telles que MediaPipe les voit.
 *
 * Mesurées sur 99 adultes debout, droits et de face (photos publiques COCO, passées dans ce même
 * détecteur ; 17 seulement pour les bras, souvent pliés ou cachés),
 * car ses points ne sont pas ceux d'un mètre ruban. L'écart entre hommes et femmes vient de l'enquête
 * ANSUR II (6 068 personnes mesurées à la main) ; pour les tibias, les photos ne le confirment pas, donc
 * une seule valeur.
 *
 * `trust` (0 à 1) : part du signal qu'on croit. Une photo reste approximative, surtout pour les
 * avant-bras : on ramène donc la mesure vers la moyenne, et on préfère dire « moyen » que se tromper.
 * C'est une estimation prudente, pas une précision vérifiée sur des personnes mesurées.
 */
const NORMS: Record<PhotoTrait, Norm> = {
  clavicles: { male: 0.279, female: 0.267, sd: 0.018, trust: 0.6 },
  torso: { male: 0.413, female: 0.405, sd: 0.018, trust: 0.7 },
  arms: { male: 0.4015, female: 0.395, sd: 0.025, trust: 0.5 },
  forearms: { male: 0.877, female: 0.857, sd: 0.044, trust: 0.4 },
  femurs: { male: 0.7525, female: 0.77, sd: 0.047, trust: 0.7 },
  tibias: { male: 0.886, female: 0.886, sd: 0.077, trust: 0.6 },
};

/** Au-delà de cette position, on parle de « court » ou de « long » (environ une personne sur six de chaque côté). */
const THRESHOLD = 0.6;
const BORDER = 0.15;

export type Reading = {
  level: Level;
  /** la proportion mesurée, et la moyenne à laquelle on la compare */
  ratio: number;
  mean: number;
  /** position par rapport à la moyenne, en écarts-types : -1 = plus court que ~84 % des gens */
  position: number;
  /** proche de la limite entre deux catégories */
  unsure: boolean;
};

export function readTrait(trait: PhotoTrait, ratio: number, sex: Sex | null | undefined): Reading {
  const n = NORMS[trait];
  const mean = sex === 'male' || sex === 'female' ? n[sex] : (n.male + n.female) / 2;
  const position = ((ratio - mean) / n.sd) * n.trust;
  return {
    level: position > THRESHOLD ? 'high' : position < -THRESHOLD ? 'low' : 'mid',
    ratio,
    mean,
    position,
    unsure: Math.abs(Math.abs(position) - THRESHOLD) < BORDER,
  };
}

/** Longueurs moyennes prises au mètre, d'un os à l'autre, en part de la taille (ANSUR II, 6 068 personnes). */
const REAL: Record<'male' | 'female', Ratios> = {
  male: { clavicles: 0.2368, torso: 0.3074, arms: 0.3434, forearms: 0.1525, femurs: 0.233, tibias: 0.2384 },
  female: { clavicles: 0.2244, torso: 0.3008, arms: 0.3392, forearms: 0.1482, femurs: 0.2329, tibias: 0.2475 },
};

/**
 * Longueur épaules-chevilles en part de la taille, telle que le détecteur la voit : moyenne sur 238 photos COCO. Au mètre,
 * elle varie de 1,3 % d'une personne à l'autre (ANSUR II), sur ces photos de 2,4 % (cheveux, chaussures, pose) : on ne croit
 * donc qu'une partie de l'écart, un peu plus avec plusieurs prises guidées.
 */
const TALL = { mean: 0.75, trust: 0.4 };

/** Chaque segment en part de la même longueur (épaules-chevilles), pour pouvoir comparer deux personnes. */
function segmentsOf(r: Ratios): Ratios {
  const femurs = r.femurs * r.torso;
  return { ...r, forearms: (r.arms * r.forearms) / (1 + r.forearms), femurs, tibias: r.tibias * femurs };
}

/**
 * Estimation en centimètres, et la moyenne pour cette taille. Le détecteur pose ses points à l'intérieur des
 * articulations : ses longueurs brutes sont plus courtes qu'au mètre. On garde donc seulement l'écart à sa propre
 * moyenne, appliqué à la vraie moyenne. `tall` corrige l'échelle : à taille égale, un corps plus ou moins long entre
 * les épaules et les chevilles.
 */
export function toCentimeters(
  ratios: Ratios,
  mean: Ratios,
  sex: Sex | null | undefined,
  heightCm: number,
  tall: number | null = null,
): { mine: Ratios; usual: Ratios } {
  const scale = tall ? 1 + TALL.trust * (tall / TALL.mean - 1) : 1;
  const seen = segmentsOf(ratios);
  const expected = segmentsOf(mean);
  const mine = {} as Ratios;
  const usual = {} as Ratios;
  for (const trait of PHOTO_TRAITS) {
    const real = sex === 'male' || sex === 'female' ? REAL[sex][trait] : (REAL.male[trait] + REAL.female[trait]) / 2;
    usual[trait] = real * heightCm;
    mine[trait] = (scale * usual[trait] * seen[trait]) / expected[trait];
  }
  return { mine, usual };
}
