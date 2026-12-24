import { cycleStatus } from '@/lib/cycle';
import { shiftDay } from '@/lib/day';
import { weekStart, workoutSets, workoutVolume } from '@/lib/feed';
import { deloadTarget, rangeFromNotes, suggestNext, warmupSets } from '@/lib/progression';
import { recentRecords } from '@/lib/records';
import { buildReport, offsetOf, periodAt } from '@/lib/report';
import { chainsToNext, linkWithNext, normalizeSupersets, unlinkSuperset } from '@/lib/superset';
import { fromFeet, fromUnit, kgToTyped, toFeet, toUnit, typedToKg } from '@/lib/units';
import { estimated1RM, formatClock, formatRest, parseNumber, platesPerSide } from '@/lib/workout-math';

import { logged, past } from './helpers';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('nombres tapés', () => {
  test('virgule et point', () => {
    expect(parseNumber('82,5')).toBe(82.5);
    expect(parseNumber('82.5')).toBe(82.5);
    expect(parseNumber('132,')).toBe(132);
    expect(parseNumber('0')).toBe(0);
  });
  test('refuse ce qui n’est pas un nombre positif', () => {
    for (const v of [undefined, '', '-5', 'abc', '1.2.3']) expect(parseNumber(v)).toBeNull();
  });
});

describe('1RM estimé', () => {
  test('formule d’Epley', () => {
    expect(estimated1RM(100, 1)).toBe(100);
    expect(estimated1RM(100, 10)).toBeCloseTo(133.33, 2);
    expect(estimated1RM(60, 30)).toBe(120);
  });
  test('rien sans charge, sans répétition ou au-delà de 30', () => {
    expect(estimated1RM(0, 10)).toBeNull();
    expect(estimated1RM(100, 0)).toBeNull();
    expect(estimated1RM(null, 5)).toBeNull();
    expect(estimated1RM(20, 31)).toBeNull();
  });
});

describe('disques', () => {
  test('charge exacte', () => {
    expect(platesPerSide(100, 'kg', 20)).toEqual({ plates: [25, 15], exact: true });
    expect(platesPerSide(20, 'kg', 20)).toEqual({ plates: [], exact: true });
    expect(platesPerSide(225, 'lb', 45)).toEqual({ plates: [45, 45], exact: true });
  });
  test('charge impossible à faire juste', () => {
    expect(platesPerSide(101, 'kg', 20).exact).toBe(false);
  });
});

test('durées', () => {
  expect(formatClock(71.2)).toBe('1:12');
  expect(formatRest(45)).toBe('45 s');
  expect(formatRest(90)).toBe('1 min 30');
  expect(formatRest(120)).toBe('2 min');
});

describe('livres', () => {
  test('chaque charge de 2,5 en 2,5 lb revient identique après enregistrement en kg', () => {
    for (let lb = 2.5; lb <= 1000; lb += 2.5) expect(toUnit(fromUnit(lb, 'lb'), 'lb')).toBe(lb);
  });
  test('saisie', () => {
    expect(typedToKg('135', 'lb')).toBe('61.23');
    expect(kgToTyped('61.23', 'lb')).toBe('135');
    expect(typedToKg('82,5', 'kg')).toBe('82,5');
    expect(typedToKg('', 'lb')).toBe('');
  });
  test('taille en pieds : aller-retour', () => {
    for (let inch = 48; inch < 90; inch += 1) {
      const ft = { ft: Math.floor(inch / 12), inch: inch % 12 };
      expect(toFeet(fromFeet(ft.ft, ft.inch))).toEqual(ft);
    }
  });
});

describe('prochaine charge', () => {
  test('toutes les séries en haut de la fourchette : on monte', () => {
    expect(suggestNext([past(80, 12), past(80, 12)], [8, 12], 'barbell', 'kg')).toEqual({ weight: 82.5, reps: 8, kind: 'increase', delta: 2.5 });
    expect(suggestNext([past(22, 12)], [8, 12], 'dumbbell', 'kg')).toMatchObject({ weight: 24, kind: 'increase' });
  });
  test('au milieu : une répétition de plus que la moins bonne série', () => {
    expect(suggestNext([past(80, 11), past(80, 9)], [8, 12], 'barbell', 'kg')).toMatchObject({ weight: 80, reps: 10, kind: 'reps' });
  });
  test('sous la fourchette : on consolide', () => {
    expect(suggestNext([past(80, 6)], [8, 12], 'barbell', 'kg')).toMatchObject({ weight: 80, reps: 8, kind: 'hold' });
  });
  test('l’échauffement et les séries plus légères ne comptent pas', () => {
    expect(suggestNext([past(100, 12, 'warmup'), past(80, 12), past(60, 5)], [8, 12], 'barbell', 'kg')).toMatchObject({ weight: 82.5 });
    expect(suggestNext([past(40, 10, 'warmup')], [8, 12], 'barbell', 'kg')).toBeNull();
  });
  test('en livres : de 5 en 5', () => {
    const next = suggestNext([past(fromUnit(135, 'lb'), 12)], [8, 12], 'barbell', 'lb');
    expect(toUnit(next!.weight, 'lb')).toBe(140);
  });
  test('décharge', () => {
    expect(deloadTarget([past(100, 8)], 'barbell', 'kg')).toEqual({ weight: 85, reps: 8, kind: 'deload', delta: -15 });
  });
  test('fourchette écrite dans la note', () => {
    expect(rangeFromNotes('Objectif : 8–10 répétitions')).toEqual([8, 10]);
    expect(rangeFromNotes('coudes serrés')).toBeNull();
    expect(rangeFromNotes('10-8')).toBeNull();
  });
});

test('échauffement : de plus en plus lourd, jamais au-dessus de la charge de travail', () => {
  expect(warmupSets(100, 'barbell', 'kg', 20)).toEqual([
    { weight: 20, reps: 10 },
    { weight: 40, reps: 8 },
    { weight: 60, reps: 5 },
    { weight: 80, reps: 3 },
  ]);
  expect(warmupSets(0, 'barbell', 'kg', 20)).toEqual([]);
  for (let w = 20; w <= 300; w += 2.5) {
    const list = warmupSets(w, 'barbell', 'kg', 20).map((s) => s.weight);
    expect(list).toEqual([...new Set(list)].sort((a, b) => a - b));
    expect(Math.max(0, ...list)).toBeLessThan(w);
  }
});

describe('supersets', () => {
  const list = (...groups: (number | null)[]) => groups.map((superset, i) => ({ id: i, superset }));
  const groups = (l: { superset?: number | null }[]) => l.map((x) => x.superset);
  test('un groupe d’un seul exercice disparaît', () => {
    expect(groups(normalizeSupersets(list(3, null, 5, 5)))).toEqual([null, null, 1, 1]);
  });
  test('relier et séparer', () => {
    expect(groups(linkWithNext(list(null, null, null), 0))).toEqual([1, 1, null]);
    expect(groups(linkWithNext(list(1, 1, null), 1))).toEqual([1, 1, 1]);
    expect(groups(linkWithNext(list(1, 1, 2, 2), 1))).toEqual([1, 1, 1, 1]);
    expect(groups(unlinkSuperset(list(1, 1, 1, 1, 1), 2))).toEqual([1, 1, null, 2, 2]);
  });
  test('le repos vient après le dernier du groupe', () => {
    const l = list(1, 1, null);
    expect([0, 1, 2].map((i) => chainsToNext(l, i))).toEqual([true, false, false]);
  });
});

describe('volume et semaines', () => {
  const w = logged('2026-12-21T18:00:00', { squat: [past(20, 10, 'warmup'), past(100, 5), past(100, 5)], planche: [past(null, 15)] });
  test('sans l’échauffement', () => {
    expect(workoutVolume(w)).toBe(1000);
    expect(workoutSets(w)).toBe(3);
  });
  test('la semaine commence le lundi', () => {
    expect(weekStart(new Date('2026-12-27T23:59:00')).getDate()).toBe(21);
    expect(weekStart(new Date('2026-12-28T00:00:00')).getDate()).toBe(28);
  });
  test('changement d’heure : aucun jour sauté ni répété', () => {
    // Paris : 29 mars et 25 octobre 2026
    for (const [from, to] of [['2026-03-30', '2026-03-23'], ['2026-10-26', '2026-10-19']]) {
      expect(shiftDay(from, -7)).toBe(to);
      const days = Array.from({ length: 8 }, (_, i) => shiftDay(from, -i));
      expect(new Set(days).size).toBe(8);
    }
    expect(shiftDay('2027-01-01', -1)).toBe('2026-12-31');
    expect(offsetOf('week', new Date('2026-11-02T10:00:00'), new Date('2026-10-20T10:00:00'))).toBe(-2);
  });
});

describe('records récents', () => {
  const history = (id: string, bestE1rm: number) => ({ [id]: { lastSets: [], bestE1rm, bestWeight: null } });
  test('un record demande une séance d’avant moins bonne', () => {
    const list = [logged('2026-12-01T18:00:00', { dc: [past(80, 5)] }), logged('2026-12-08T18:00:00', { dc: [past(85, 5)] })];
    const records = recentRecords(list, history('dc', estimated1RM(85, 5)!));
    expect(records).toHaveLength(1);
    expect(records[0].at).toBe(list[1].started_at);
  });
  test('première séance : pas un record', () => {
    expect(recentRecords([logged('2026-12-01T18:00:00', { dc: [past(80, 5)] })], history('dc', estimated1RM(80, 5)!))).toEqual([]);
  });
});

describe('rapport de la semaine', () => {
  const now = new Date('2026-12-23T12:00:00');
  const all = [
    logged('2026-12-08T18:00:00', { dc: [past(80, 5)], squat: [past(100, 5)] }),
    logged('2026-12-15T18:00:00', { dc: [past(82.5, 5)], squat: [past(110, 5)] }),
    logged('2026-12-21T18:00:00', { dc: [past(85, 5)], squat: [past(105, 5)], neuf: [past(10, 10)] }),
  ];
  const build = (offset: number) =>
    buildReport(all, periodAt('week', now, offset), { now, goal: 1, trackingOf: () => 'weight_reps', muscleOf: () => 'chest' });
  test('semaine en cours', () => {
    const r = build(0);
    expect(r.current).toBe(true);
    expect(r.stats.workouts).toBe(1);
    expect(r.stats.volume).toBe(85 * 5 + 105 * 5 + 100);
    expect(r.records.map((x) => x.exerciseId)).toEqual(['dc']);
    expect(r.changes.map((x) => x.exerciseId)).toEqual(['squat']);
    expect(r.firstTimes).toBe(1);
  });
  test('semaine d’avant', () => {
    const r = build(-1);
    expect(r.current).toBe(false);
    expect(r.records.map((x) => x.exerciseId).sort()).toEqual(['dc', 'squat']);
  });
});

test('cycle : la dernière semaine est la décharge', () => {
  const cycle = { userId: 'u', startedAt: new Date('2026-12-01T19:00:00').toISOString(), weeks: 4 as const };
  const at = (d: string) => cycleStatus(cycle, new Date(d).getTime());
  expect(at('2026-12-01T20:00:00')).toMatchObject({ week: 1, deload: false, done: false });
  expect(at('2026-12-08T00:00:00')).toMatchObject({ week: 2 });
  expect(at('2026-12-22T09:00:00')).toMatchObject({ week: 4, deload: true, done: false });
  expect(at('2026-12-29T09:00:00')).toMatchObject({ deload: false, done: true });
});
