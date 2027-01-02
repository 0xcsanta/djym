import i18n from '@/i18n';
import { toCsv } from '@/lib/csv';
import { parseCsv } from '@/lib/import-parse';
import { parseNum, showNum } from '@/lib/parse-num';
import { programMinutes, PROGRAMS } from '@/lib/programs';
import { plannedMinutes } from '@/lib/rest';
import { doubtOf } from '@/lib/set-doubt';
import { editPlan, problemOf, withNewSet, type DraftExercise } from '@/lib/workout-edit';
import { useWorkout } from '@/lib/workout-store';

import { exercise } from './helpers';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(async () => ({ data: [], error: null, status: 200 })) } }));

const never = { bestWeight: null, bestReps: null, doneWeight: 0, doneReps: 0 };
const bench = { ...never, bestWeight: 80, bestReps: 10 };

describe('faute de frappe dans une série', () => {
  test('zéro de trop', () => {
    expect(doubtOf({ weight: '800', reps: '8' }, 'weight_reps', bench)).toEqual({ field: 'weight', value: 800, best: 80, max: null });
    expect(doubtOf({ weight: '80', reps: '812' }, 'weight_reps', bench)?.field).toBe('reps');
  });
  test('progrès normal : aucune question', () => {
    for (const weight of ['80', '85', '100', '140']) expect(doubtOf({ weight, reps: '8' }, 'weight_reps', bench)).toBeNull();
    expect(doubtOf({ weight: '30', reps: '12' }, 'weight_reps', { ...never, bestWeight: 10 })).toBeNull();
    expect(doubtOf({ weight: '180', reps: '5' }, 'weight_reps', never)).toBeNull();
  });
  test('déjà confirmé dans la séance : on ne redemande pas', () => {
    expect(doubtOf({ weight: '200', reps: '8' }, 'weight_reps', { ...bench, doneWeight: 200 })).toBeNull();
  });
  test('impossible : refusé', () => {
    expect(doubtOf({ weight: '99999', reps: '8' }, 'weight_reps', { ...bench, doneWeight: 99999 })?.max).toBe(2000);
  });
  test('série validée puis corrigée avec une erreur : plus validée tant que ce n’est pas confirmé', () => {
    const store = () => useWorkout.getState();
    store().start('u', 'Test');
    store().addExercises([exercise('dc')]);
    const ex = store().active!.exercises[0];
    const set = () => store().active!.exercises[0].sets[0];
    store().setValue(ex.id, set().id, 'weight', '80');
    store().setValue(ex.id, set().id, 'reps', '8');
    store().toggleDone(ex.id, set().id);
    store().setValue(ex.id, set().id, 'weight', '800');
    expect(set().done).toBe(false);
    store().setValue(ex.id, set().id, 'weight', '82,5');
    expect(set().done).toBe(true);
  });
});

describe('corriger une séance terminée', () => {
  const before: DraftExercise[] = [
    {
      id: 'we1',
      exerciseId: 'dc',
      tracking: 'weight_reps',
      sets: [
        { id: 's1', position: 0, type: 'normal', values: { weight: '80', reps: '8' } },
        { id: 's2', position: 1, type: 'normal', values: { weight: '800', reps: '8' } },
      ],
    },
    { id: 'we2', exerciseId: 'tr', tracking: 'reps', sets: [{ id: 's3', position: 0, type: 'normal', values: { reps: '10' } }] },
  ];
  const fixed = (weight: string) => [{ ...before[0], sets: [before[0].sets[0], { ...before[0].sets[1], values: { weight, reps: '8' } }] }, before[1]];

  test('seule la série changée est écrite', () => {
    const plan = editPlan(before, fixed('80,5'));
    expect(plan.rows).toEqual([
      { id: 's2', workout_exercise_id: 'we1', position: 1, set_type: 'normal', weight_kg: 80.5, reps: 8, duration_seconds: null, distance_m: null },
    ]);
    expect(plan.removedSets).toEqual([]);
    expect(problemOf(before, fixed('80,5'))).toBeNull();
  });
  test('rien de changé : rien à écrire, même avec un vieux chiffre absurde', () => {
    expect(editPlan(before, before)).toEqual({ rows: [], removedSets: [], removedExercises: [] });
    expect(problemOf(before, before)).toBeNull();
  });
  test('série et exercice retirés', () => {
    const plan = editPlan(before, [{ ...before[0], sets: [before[0].sets[0]] }, { ...before[1], sets: [] }]);
    expect(plan).toEqual({ rows: [], removedSets: ['s2'], removedExercises: ['we2'] });
  });
  test('série ajoutée : à la suite, avec les chiffres de la dernière', () => {
    const added = withNewSet(before[0]);
    expect(added.sets[2]).toMatchObject({ position: 2, values: { weight: '800', reps: '8' } });
    expect(before[0].sets).toHaveLength(2);
  });
  test('chiffre manquant, tout retiré, chiffre surprenant', () => {
    expect(problemOf(before, fixed(''))).toBe('incomplete');
    expect(problemOf(before, before.map((ex) => ({ ...ex, sets: [] })))).toBe('empty');
    expect(problemOf([fixed('80')[0]], [{ ...fixed('80')[0], sets: [before[0].sets[0], { ...before[0].sets[1], values: { weight: '900', reps: '8' } }] }])).toMatchObject({ value: 900, max: null });
  });
});

describe('export CSV', () => {
  const rows = [
    ['exercice', 'kg', 'note'],
    ['Développé; couché', 82.5, '=HYPERLINK("http://x")'],
    ['-curl', -3, 'deux\r\nlignes'],
  ];
  test('français : point-virgule et virgule décimale ; formules neutralisées', () => {
    expect(toCsv(rows, 'fr')).toBe(`exercice;kg;note\n"Développé; couché";82,5;"'=HYPERLINK(""http://x"")"\n'-curl;-3;"deux\r\nlignes"`);
  });
  test('anglais : virgule et point', () => {
    expect(toCsv(rows, 'en').split('\n')[1]).toBe(`"Développé; couché",82.5,"'=HYPERLINK(""http://x"")"`);
  });
  test('se relit', () => {
    for (const lang of ['fr', 'en']) expect(parseCsv(toCsv(rows, lang)).map((r) => r.length)).toEqual([3, 3, 3]);
  });
});

test('durée d’un programme : même calcul que la routine ajoutée', () => {
  for (const p of PROGRAMS) expect(programMinutes(p)).toBeGreaterThanOrEqual(5);
  const ppl = PROGRAMS.find((p) => p.id === 'ppl')!;
  const each = ppl.routines.map((r) => plannedMinutes(r.items.map((it) => ({ restSeconds: it.rest, sets: Array(it.sets).fill({}) }))));
  expect(programMinutes(ppl)).toBeGreaterThanOrEqual(Math.min(...each));
  expect(programMinutes(ppl)).toBeLessThanOrEqual(Math.max(...each));
});

test('chiffres en français : virgule, et relisibles', async () => {
  await i18n.changeLanguage('fr');
  expect(showNum(1.14)).toBe('1,1');
  expect(parseNum(showNum(12.5))).toBe(12.5);
  await i18n.changeLanguage('en');
  expect(showNum(1.14)).toBe('1.1');
});
