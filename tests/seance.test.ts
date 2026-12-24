import type { Routine } from '@/lib/routines';
import { supabase } from '@/lib/supabase';
import { FORGOTTEN_MS, idleMs, lastSetAt } from '@/lib/workout-idle';
import { useWorkout } from '@/lib/workout-store';

import { exercise, past } from './helpers';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = supabase.rpc as unknown as jest.Mock;
type Payload = { id: string; started_at: string; ended_at: string; exercises: { exercise_id: string; sets: Record<string, unknown>[] }[] };

const OK = { data: 'ok', error: null, status: 200 };
const OFFLINE = { data: null, error: { message: 'TypeError: Failed to fetch', code: '' }, status: 0 };
const REFUSED = { data: null, error: { message: 'exercise_not_found', code: '23503' }, status: 409 };

/** Réponses du faux serveur ; par défaut tout est accepté et rien n'est connu. */
let save: (p: Payload) => unknown = () => OK;
let known: (ids: string[]) => unknown = () => ({ data: [], error: null, status: 200 });
let saved: string[] = [];

const store = () => useWorkout.getState();
const flush = () => new Promise((r) => setTimeout(r, 0));
const first = () => store().active!.exercises[0];

beforeEach(() => {
  save = () => OK;
  known = () => ({ data: [], error: null, status: 200 });
  saved = [];
  rpc.mockImplementation(async (name: string, args: { p: Payload; p_exercise_ids: string[] }) => {
    if (name === 'exercise_history') return known(args.p_exercise_ids);
    const res = await save(args.p);
    if (res === OK) saved.push(args.p.id);
    return res;
  });
  useWorkout.setState({ active: null, rest: null, history: {}, pending: [], lastFinished: null, flash: null, restPrefs: {} });
});

/** Fait une séance d'une série et la termine. */
async function session(weight = '80', reps = '8') {
  store().start('u', 'Test');
  store().addExercises([exercise('dc')]);
  const id = store().active!.id;
  const ex = first();
  store().setValue(ex.id, ex.sets[0].id, 'weight', weight);
  store().setValue(ex.id, ex.sets[0].id, 'reps', reps);
  store().toggleDone(ex.id, ex.sets[0].id);
  store().finish('Test');
  return id;
}

describe('envoi des séances', () => {
  test('envoyée tout de suite', async () => {
    const id = await session();
    await flush();
    expect(saved).toEqual([id]);
    expect(store().pending).toEqual([]);
    expect(store().flash).toBe('saved');
  });

  test('hors ligne : gardée, puis envoyée', async () => {
    save = () => OFFLINE;
    const id = await session();
    await flush();
    expect(store().pending).toHaveLength(1);
    expect(store().flash).toBe('savedOffline');
    save = () => OK;
    await store().sync('u');
    expect(saved).toEqual([id]);
    expect(store().pending).toEqual([]);
  });

  test('une séance refusée ne bloque pas les suivantes', async () => {
    save = () => OFFLINE;
    const bad = await session();
    await flush();
    const good = await session();
    await flush();
    save = (p) => (p.id === bad ? REFUSED : OK);
    await store().sync('u');
    expect(saved).toEqual([good]);
    expect(store().pending.map((p) => [p.payload.id, p.lastError])).toEqual([[bad, 'exercise_not_found']]);
  });

  test('hors ligne : on n’insiste pas sur toute la file', async () => {
    save = () => OFFLINE;
    await session();
    await flush();
    await session();
    await flush();
    rpc.mockClear();
    await store().sync('u');
    expect(rpc.mock.calls.filter(([name]) => name === 'save_workout')).toHaveLength(1);
  });

  test('séance terminée pendant un envoi : elle part aussi', async () => {
    let release = () => {};
    const wait = new Promise<void>((r) => (release = r));
    let calls = 0;
    save = async () => {
      calls += 1;
      if (calls === 1) await wait;
      return OK;
    };
    const a = await session();
    const b = await session();
    release();
    await flush();
    await flush();
    expect(saved).toEqual([a, b]);
    expect(store().pending).toEqual([]);
    expect(store().flash).toBe('saved');
  });

  test('valeurs absurdes ramenées aux limites de la base', async () => {
    let sent: Payload | null = null;
    save = (p) => {
      sent = p;
      return OK;
    };
    await session('9999999', '9999999');
    await flush();
    expect(sent!.exercises[0].sets[0]).toMatchObject({ weight_kg: 9999.99, reps: 1000 });
  });

  test('horloge reculée pendant la séance : la fin n’est pas avant le début', async () => {
    let sent: Payload | null = null;
    save = (p) => {
      sent = p;
      return OK;
    };
    store().start('u', 'Test');
    store().addExercises([exercise('dc')]);
    useWorkout.setState((s) => ({ active: { ...s.active!, startedAt: new Date(Date.now() + 3600_000).toISOString() } }));
    const ex = first();
    store().setValue(ex.id, ex.sets[0].id, 'weight', '80');
    store().setValue(ex.id, ex.sets[0].id, 'reps', '8');
    store().toggleDone(ex.id, ex.sets[0].id);
    store().finish('Test');
    await flush();
    expect(sent!.ended_at >= sent!.started_at).toBe(true);
  });
});

describe('séries', () => {
  const routine: Routine = {
    id: 'r',
    name: 'Push',
    notes: '',
    exercises: [
      {
        id: 're',
        exerciseId: 'dc',
        restSeconds: 90,
        notes: '',
        sets: [1, 2, 3].map(() => ({ type: 'normal' as const, weight: 60, reps: 10, seconds: null })),
      },
    ],
  };

  test('vider une série faite l’enlève des séries faites, la remplir la remet', () => {
    store().startFromRoutine('u', routine, [exercise('dc')]);
    const { id, sets } = first();
    store().toggleDone(id, sets[0].id);
    expect(first().sets[0].done).toBe(true);
    store().setValue(id, sets[0].id, 'reps', '');
    expect(first().sets[0].done).toBe(false);
    store().setValue(id, sets[0].id, 'reps', '8');
    expect(first().sets[0]).toMatchObject({ done: true, values: { weight: '60', reps: '8' } });
  });

  test('taper une valeur remplit les séries suivantes sans les valider', () => {
    store().startFromRoutine('u', routine, [exercise('dc')]);
    const { id, sets } = first();
    store().setValue(id, sets[0].id, 'weight', '70');
    expect(first().sets.map((s) => [s.values.weight, s.done])).toEqual([['70', false], ['70', false], ['70', false]]);
  });

  test('une série incomplète ne se valide pas, 0 kg si', () => {
    store().start('u', 'Test');
    store().addExercises([exercise('dc')]);
    const { id, sets } = first();
    expect(store().toggleDone(id, sets[0].id)).toBe(false);
    store().setValue(id, sets[0].id, 'weight', '0');
    store().setValue(id, sets[0].id, 'reps', '12');
    expect(store().toggleDone(id, sets[0].id)).toBe(true);
  });

  test('record : au-dessus du meilleur connu, jamais sur un échauffement', () => {
    useWorkout.setState({ history: { dc: { lastSets: [past(60, 10)], bestE1rm: 80, bestWeight: 60 } } });
    store().startFromRoutine('u', routine, [exercise('dc')]);
    const { id, sets } = first();
    store().toggleDone(id, sets[0].id); // 60 × 10 = 80 : égalité
    expect(first().sets[0].record).toBe(false);
    store().setValue(id, sets[1].id, 'weight', '65');
    store().toggleDone(id, sets[1].id);
    expect(first().sets[1].record).toBe(true);
    store().setType(id, sets[1].id, 'warmup');
    expect(first().sets[1].record).toBe(false);
  });

  test('le bilan ne compte pas l’échauffement', async () => {
    store().startFromRoutine('u', routine, [exercise('dc')]);
    const { id, sets } = first();
    store().setType(id, sets[0].id, 'warmup');
    for (const s of sets) store().toggleDone(id, s.id);
    store().finish('Push');
    expect(store().lastFinished).toMatchObject({ volume: 1200, sets: 2, exercises: 1 });
    await flush();
  });

  test('repos : relancé après une série, pas avant une dégressive', () => {
    store().startFromRoutine('u', routine, [exercise('dc')]);
    const { id, sets } = first();
    store().toggleDone(id, sets[0].id);
    expect(store().rest?.total).toBe(90);
    store().setType(id, sets[2].id, 'drop');
    store().toggleDone(id, sets[1].id);
    expect(store().rest).toBeNull();
  });
});

describe('dernière séance', () => {
  const row = (id: string, w: number, r: number) => ({ exercise_id: id, last_sets: [past(w, r), past(w, r)], best_e1rm: 100, best_weight: w });

  test('un exercice ajouté pendant un chargement reçoit quand même ses valeurs', async () => {
    const answers: Record<string, () => void> = {};
    known = (ids) => new Promise((r) => (answers[ids[0]] = () => r({ data: ids.map((i) => row(i, i === 'a' ? 50 : 70, 9)), error: null, status: 200 })));
    store().start('u', 'Test');
    store().addExercises([exercise('a')]);
    store().addExercises([exercise('b')]);
    await flush();
    answers.a();
    await flush();
    answers.b();
    await flush();
    expect(store().active!.exercises.map((e) => e.sets[0].values.weight)).toEqual(['50', '70']);
  });

  test('plus de 100 exercices connus : tous rechargés', async () => {
    const asked: string[] = [];
    known = (ids) => {
      expect(ids.length).toBeLessThanOrEqual(100);
      asked.push(...ids);
      return { data: ids.map((i) => row(i, 40, 10)), error: null, status: 200 };
    };
    await store().loadHistory(Array.from({ length: 230 }, (_, i) => `e${i}`));
    expect(new Set(asked).size).toBe(230);
    expect(store().history.e229.bestWeight).toBe(40);
  });
});

describe('séance oubliée', () => {
  const HOUR = 3600_000;
  /** Séance lancée il y a 6 h, avec une série validée il y a 5 h si `withSet`. */
  function left(withSet: boolean) {
    store().start('u', 'Test');
    store().addExercises([exercise('dc')]);
    const ex = first();
    store().setValue(ex.id, ex.sets[0].id, 'weight', '80');
    store().setValue(ex.id, ex.sets[0].id, 'reps', '8');
    if (withSet) store().toggleDone(ex.id, ex.sets[0].id);
    const at = (h: number) => new Date(Date.now() - h * HOUR).toISOString();
    useWorkout.setState((s) => ({
      active: {
        ...s.active!,
        startedAt: at(6),
        exercises: s.active!.exercises.map((e) => ({ ...e, sets: e.sets.map((x) => (x.done ? { ...x, completedAt: at(5) } : x)) })),
      },
    }));
  }

  test('terminée à l’heure de la dernière série', async () => {
    let sent: Payload | null = null;
    save = (p) => {
      sent = p;
      return OK;
    };
    left(true);
    expect(Math.round(idleMs(store().active!, Date.now()) / HOUR)).toBe(5);
    const last = lastSetAt(store().active!)!;
    expect(store().finish('Test', last)).toEqual({ ok: true });
    await flush();
    expect(sent!.ended_at).toBe(last);
    expect(Math.round((Date.parse(sent!.ended_at) - Date.parse(sent!.started_at)) / HOUR)).toBe(1);
    expect(store().lastFinished?.endedAt).toBe(last);
  });

  test('sans série validée : comptée depuis le lancement', () => {
    left(false);
    expect(lastSetAt(store().active!)).toBeNull();
    expect(Math.round(idleMs(store().active!, Date.now()) / HOUR)).toBe(6);
  });

  test('« Continuer » : la question ne revient pas tout de suite', () => {
    left(true);
    store().keepGoing();
    expect(idleMs(store().active!, Date.now())).toBeLessThan(1000);
    expect(idleMs(store().active!, Date.now() + FORGOTTEN_MS)).toBeGreaterThanOrEqual(FORGOTTEN_MS);
  });
});
