import { agree, combine, movePoints, toCentimeters, type Figure, type Landmark, type PoseMeasure, type Ratios } from '@/lib/morpho-measure';
import { frameOf, frontWidths, girthsOf, middle, sideDepths, tallOf, type Mask } from '@/lib/silhouette';

const W = 600;
const H = 1000;
/** personne de 900 pixels de haut, du crâne (y = 50) au sol (y = 950) */
const TOP = 50;
const SIZE = 900;
const y = (level: number) => TOP + SIZE - level * SIZE;

function maskOf(shapes: ((x: number, y: number) => boolean)[]): Mask {
  const data = new Float32Array(W * H);
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) data[i * W + j] = shapes.some((s) => s(j, i)) ? 1 : 0;
  return { data, width: W, height: H };
}
const box = (x0: number, x1: number, y0: number, y1: number) => (px: number, py: number) => px >= x0 && px <= x1 && py >= y0 && py <= y1;
/** bande de largeur w autour du segment a-b */
const band = (a: [number, number], b: [number, number], w: number) => (px: number, py: number) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const t = ((px - a[0]) * (b[0] - a[0]) + (py - a[1]) * (b[1] - a[1])) / l;
  const d = Math.abs((px - a[0]) * (b[1] - a[1]) - (py - a[1]) * (b[0] - a[0])) / l;
  return t >= 0 && t <= l && d <= w / 2;
};
function points(at: Record<number, [number, number]>): Landmark[] {
  return Array.from({ length: 33 }, (_, i) => ({ x: (at[i]?.[0] ?? 0) / W, y: (at[i]?.[1] ?? 0) / H, z: 0, visibility: 1 }));
}

const front = {
  0: [300, 120], 11: [370, y(0.8)], 12: [230, y(0.8)], 13: [440, y(0.62)], 14: [160, y(0.62)], 15: [500, y(0.47)], 16: [100, y(0.47)],
  23: [335, y(0.52)], 24: [265, y(0.52)], 25: [335, y(0.28)], 26: [265, y(0.28)], 27: [335, y(0.04)], 28: [265, y(0.04)],
} as Record<number, [number, number]>;
const head = box(265, 335, TOP, y(0.8));
const legs = [box(300, 375, y(0.52), y(0)), box(225, 299, y(0.52), y(0))];
const arms = [band(front[11], front[13], 46), band(front[13], front[15], 40), band(front[12], front[14], 46), band(front[14], front[16], 40)];

test('photo de face : taille, largeurs et bras', () => {
  const f = frameOf(maskOf([head, box(225, 375, y(0.82), y(0.5)), ...legs, ...arms]), points(front))!;
  expect(f.size).toBeCloseTo(SIZE, -1);
  expect(tallOf(f)).toBeCloseTo(0.76, 1);
  const w = frontWidths(f);
  // buste de 150 pixels sur 900 ; bras de 46 ; cuisse de 75
  expect(w.waist).toBeCloseTo(151 / 900, 2);
  expect(w.arm).toBeCloseTo(46 / 900, 2);
  expect(w.thigh).toBeCloseTo(75 / 900, 2);
  expect(w.chest).toBeCloseTo(151 / 900, 2);
});

test('bras collés : pas de tour inventé', () => {
  const close = { ...front, 13: [385, y(0.62)], 14: [215, y(0.62)], 15: [385, y(0.47)], 16: [215, y(0.47)] } as typeof front;
  const f = frameOf(maskOf([head, box(190, 410, y(0.82), y(0.44)), ...legs]), points(close))!;
  const w = frontWidths(f);
  expect(w.waist).toBeUndefined();
  expect(w.chest).toBeUndefined();
});

test('tête coupée : pas d’échelle', () => {
  expect(frameOf(maskOf([box(265, 335, 0, y(0.8)), box(225, 375, y(0.82), y(0.5)), ...legs]), points(front))).toBeNull();
});

test('de profil, les bras tendus devant ne comptent pas dans l’épaisseur', () => {
  const side = Object.fromEntries(Object.entries(front).map(([i, p]) => [i, [300, p[1]]])) as typeof front;
  const f = frameOf(maskOf([head, box(250, 350, y(0.82), y(0.5)), box(255, 345, y(0.52), y(0)), box(300, 560, y(0.83), y(0.77))]), points(side))!;
  const d = sideDepths(f);
  expect(d.chest).toBeCloseTo(101 / 900, 2);
  expect(d.waist).toBeCloseTo(101 / 900, 2);
  expect(d.thigh).toBeCloseTo(91 / 900, 2);
});

test('tours : un homme moyen d’ANSUR retrouve ses vrais tours', () => {
  const heightCm = 175.6;
  const part = (cm: number) => cm / heightCm;
  const g = girthsOf(
    { chest: part(33), waist: part(32.6), thigh: part(18), arm: part(10.5) },
    { chest: part(25.4), waist: part(23.8), thigh: part(19) },
    { heightCm, weightKg: 85.5, sex: 'male' },
  );
  expect(Math.abs(g.chest! - 105.9)).toBeLessThan(4);
  expect(Math.abs(g.waist! - 94.1)).toBeLessThan(1.5);
  expect(Math.abs(g.thigh! - 62.5)).toBeLessThan(3);
  expect(g.arm).toBeCloseTo(33, 0);
  // sans profil, seul le bras ; sans poids, on estime quand même
  expect(Object.keys(girthsOf({ waist: 0.18, arm: 0.06 }, null, { heightCm, weightKg: 85, sex: 'male' }))).toEqual(['arm']);
  const alone = girthsOf({ waist: part(30) }, { waist: part(21.3) }, { heightCm: 163, weightKg: null, sex: null });
  expect(alone.waist).toBeGreaterThan(75);
});

test('plusieurs prises : la valeur du milieu, sans se laisser tromper par une prise ratée', () => {
  const ratios: Ratios = { clavicles: 0.28, torso: 0.41, arms: 0.4, forearms: 0.88, femurs: 0.75, tibias: 0.89 };
  const figure = (n: number) => ({ width: n, height: 1000 }) as Figure;
  const take = (n: number, over: Partial<Ratios>, waist: number): PoseMeasure => ({ ratios: { ...ratios, ...over }, figure: figure(n), tall: 0.75, widths: { waist } });
  const a = take(1, {}, 0.17);
  const b = take(2, { femurs: 0.77 }, 0.18);
  const bad = take(3, { femurs: 0.95 }, 0.19);
  const c = take(4, { femurs: 0.76 }, 0.18);
  expect(agree([a, b], 3)).toBe(false);
  expect(agree([a, b, bad], 3)).toBe(false);
  expect(agree([a, b, bad, c], 3)).toBe(true);
  const { measure } = combine([a, b, c]);
  expect(measure.ratios.femurs).toBe(0.76);
  expect(measure.widths?.waist).toBe(0.18);
  expect(middle([{ arm: 0.05 }, {}, {}])).toEqual({});
});

test('point déplacé : seules les mesures concernées changent', () => {
  const side = (x: number) => ({ shoulder: [x, 200], elbow: [x, 350], wrist: [x, 480], hip: [x, 480], knee: [x, 700], ankle: [x, 900] }) as Figure['left'];
  const before: Figure = { width: 400, height: 1000, nose: [200, 100], left: side(260), right: side(140) };
  const after: Figure = { ...before, left: { ...before.left, elbow: [260, 365] } };
  const ratios: Ratios = { clavicles: 0.28, torso: 0.41, arms: 0.4, forearms: 0.88, femurs: 0.75, tibias: 0.89 };
  const next = movePoints(ratios, before, after);
  expect(next.forearms).toBeLessThan(0.88);
  expect(next.arms).toBeCloseTo(0.4, 5);
  expect(next.femurs).toBe(0.75);
  expect(movePoints(ratios, before, before)).toEqual(ratios);
});

test('échelle : un corps plus long entre épaules et chevilles donne des longueurs un peu plus grandes', () => {
  const r: Ratios = { clavicles: 0.279, torso: 0.413, arms: 0.4015, forearms: 0.877, femurs: 0.7525, tibias: 0.886 };
  const usual = toCentimeters(r, r, 'male', 180).mine.arms;
  expect(toCentimeters(r, r, 'male', 180, 0.75).mine.arms).toBeCloseTo(usual, 5);
  expect(toCentimeters(r, r, 'male', 180, 0.78).mine.arms).toBeGreaterThan(usual);
});
