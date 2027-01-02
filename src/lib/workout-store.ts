/**
 * Séance en cours, gardée sur l'appareil : le réseau passe mal en salle.
 * Rien n'est envoyé pendant la séance. À la fin, la séance part dans une file d'attente
 * (`pending`) et est envoyée à Supabase dès que possible, en un seul appel (save_workout).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LibraryExercise, Tracking } from '@/lib/exercises';
import { useCycle } from '@/lib/cycle';
import { weightStep } from '@/lib/progression';
import { restAfter, withRest } from '@/lib/rest';
import { doubtOf, type Doubt } from '@/lib/set-doubt';
import { routineSetValues, type Routine } from '@/lib/routines';
import { supabase } from '@/lib/supabase';
import { chainsToNext, linkWithNext, normalizeSupersets, unlinkSuperset } from '@/lib/superset';
import { applyTechnique, techniqueById, type TechniqueId } from '@/lib/techniques';
import { activeWeakZone, rebalance, type WeakChange } from '@/lib/weak-point';
import { toUnit } from '@/lib/units';
import { usePrefs } from '@/lib/prefs';
import { BAR_WEIGHT, estimated1RM, parseNumber } from '@/lib/workout-math';

export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';
export type Field = 'weight' | 'reps' | 'seconds' | 'km' | 'minutes';
export type Values = Partial<Record<Field, string>>;

export const FIELDS: Record<Tracking, Field[]> = {
  weight_reps: ['weight', 'reps'],
  reps: ['reps'],
  duration: ['seconds'],
  distance_duration: ['km', 'minutes'],
};

export type WorkoutSet = {
  id: string;
  type: SetType;
  values: Values;
  done: boolean;
  /** repos après cette série ; absent : celui de l'exercice */
  rest?: number | null;
  completedAt?: string;
  /** record battu sur cette série (1RM estimé) */
  record?: boolean;
};

export type WorkoutExercise = {
  id: string;
  exerciseId: string;
  names: { fr: string; en: string };
  tracking: Tracking;
  equipment: string;
  restSeconds: number;
  notes: string;
  showNotes: boolean;
  sets: WorkoutSet[];
  /** répétitions cibles de la routine d'origine (pour la charge suggérée) */
  targetReps?: number;
  /** groupe de superset ou de circuit (exercices qui se suivent avec le même numéro) */
  superset?: number | null;
  /** pas encore touché : les valeurs de la dernière fois peuvent encore s'y mettre si elles arrivent après */
  fresh?: boolean;
};

export type ActiveWorkout = {
  id: string;
  userId: string;
  name: string;
  startedAt: string;
  exercises: WorkoutExercise[];
  /** routine d'origine, si la séance a été lancée depuis une routine */
  routineId?: string;
  /** séries déplacées vers le point faible au lancement */
  weakChange?: WeakChange;
  /** « Continuer » répondu quand la séance semblait oubliée */
  keptAt?: string;
};

export type HistorySet = {
  set_type: SetType;
  weight_kg: number | null;
  reps: number | null;
  duration_seconds: number | null;
  distance_m: number | null;
};

export type ExerciseHistory = {
  lastSets: HistorySet[];
  bestE1rm: number | null;
  bestWeight: number | null;
};

type Pending = { userId: string; payload: Record<string, unknown>; lastError?: string };

/** Bilan de la séance qu'on vient de terminer (écran de fin et carte à partager). */
export type FinishedSummary = {
  id: string;
  userId: string;
  name: string;
  startedAt: string;
  endedAt: string;
  volume: number;
  sets: number;
  exercises: number;
  /** exercices faits, pour proposer les bons étirements (absent des bilans d'avant cette fonction) */
  exerciseIds?: string[];
  /** meilleur record de chaque exercice battu pendant la séance (1RM estimé, kg) */
  records: { names: { fr: string; en: string }; e1rm: number }[];
};

type Rest = { endsAt: number; total: number };

type FinishResult = { ok: true } | { ok: false; reason: 'nothing' };

type WorkoutState = {
  active: ActiveWorkout | null;
  rest: Rest | null;
  history: Record<string, ExerciseHistory>;
  restPrefs: Record<string, number>;
  /** poids de la barre choisi pour un exercice (kg) */
  barPrefs: Record<string, number>;
  pending: Pending[];
  /** message à afficher après l'enregistrement (non conservé) */
  flash: 'saved' | 'savedOffline' | null;
  /** bilan de la dernière séance terminée, affiché une fois */
  lastFinished: FinishedSummary | null;
  /** séance qui vient d'être lancée : proposer l'échauffement (non conservé) */
  askWarmup: boolean;
  clearAskWarmup: () => void;
  clearLastFinished: () => void;

  start: (userId: string, name: string) => void;
  /** Séance pré-remplie avec les exercices et les séries cibles d'une routine. */
  startFromRoutine: (userId: string, routine: Routine, library: LibraryExercise[]) => void;
  discard: () => void;
  rename: (name: string) => void;
  addExercises: (list: LibraryExercise[]) => void;
  removeExercise: (weId: string) => void;
  moveExercise: (weId: string, delta: -1 | 1) => void;
  /** Superset avec l'exercice suivant. */
  linkNext: (weId: string) => void;
  /** Technique d'intensification : ajoute les séries ou la consigne prévues. */
  addTechnique: (weId: string, id: TechniqueId, lang: 'fr' | 'en') => void;
  /** Ajoute un exercice juste avant ou après, enchaîné sans repos (pré-fatigue, antagoniste…). */
  addPartner: (weId: string, ex: LibraryExercise, place: 'before' | 'after', note: string) => void;
  /** Série de 100 en fin de séance pour le point faible. */
  addHundred: (ex: LibraryExercise, lang: 'fr' | 'en') => void;
  unlink: (weId: string) => void;
  setNotes: (weId: string, notes: string) => void;
  toggleNotes: (weId: string) => void;
  /** Repos après une série, ou après toutes sans `setId`. */
  setRest: (weId: string, seconds: number, setId?: string) => void;
  setBar: (exerciseId: string, kg: number) => void;
  addSet: (weId: string) => void;
  removeSet: (weId: string, setId: string) => void;
  setType: (weId: string, setId: string, type: SetType) => void;
  setValue: (weId: string, setId: string, field: Field, value: string) => void;
  /** Met la charge et les répétitions suggérées dans les séries de travail pas encore validées. */
  applyTarget: (weId: string, weight: number, reps: number) => void;
  /** Remplace les échauffements non validés par ceux donnés, en tête d'exercice. */
  addWarmup: (weId: string, sets: { weight: number; reps: number }[]) => void;
  /** Valide ou dévalide une série. Renvoie false si une valeur manque. */
  toggleDone: (weId: string, setId: string) => boolean;
  adjustRest: (deltaSeconds: number) => void;
  skipRest: () => void;
  loadHistory: (exerciseIds: string[]) => Promise<void>;
  /** `endedAt` : heure de fin réelle d'une séance oubliée ; maintenant si absent. */
  finish: (name: string, endedAt?: string) => FinishResult;
  /** La séance restée ouverte n'est pas finie. */
  keepGoing: () => void;
  sync: (userId: string) => Promise<void>;
  clearFlash: () => void;
};

// ---------------------------------------------------------------------------
// Aides
// ---------------------------------------------------------------------------

/** Valeurs de la série au même rang lors de la dernière séance, prêtes à afficher. */
export function previousValues(history: ExerciseHistory | undefined, index: number, tracking: Tracking): Values {
  const h = history?.lastSets[index];
  return h ? valuesOf(h, tracking) : {};
}

/** Série enregistrée -> ce qu'on montre dans les champs. */
export function valuesOf(h: Omit<HistorySet, 'set_type'>, tracking: Tracking): Values {
  const v: Values = {};
  const str = (n: number | null) => (n === null || n === undefined ? undefined : String(Number(n)));
  if (tracking === 'weight_reps') {
    v.weight = str(h.weight_kg);
    v.reps = str(h.reps);
  } else if (tracking === 'reps') {
    v.reps = str(h.reps);
  } else if (tracking === 'duration') {
    v.seconds = str(h.duration_seconds);
  } else {
    v.km = h.distance_m === null ? undefined : String(Number(h.distance_m) / 1000);
    v.minutes = h.duration_seconds === null ? undefined : String(Math.round(Number(h.duration_seconds) / 6) / 10);
  }
  return v;
}

/** Échauffements, dégressives et séries de travail se comparent entre eux, pas les uns aux autres. */
const kindOf = (type: SetType) => (type === 'warmup' || type === 'drop' ? type : 'work');

/**
 * Remplit les séries avec ce qui a été fait la dernière fois, quelle que soit la routine : même charge et mêmes
 * répétitions, série par série. S'il y a plus de séries que la dernière fois, la dernière connue sert pour les suivantes.
 */
function withLastTime(ex: WorkoutExercise, history: ExerciseHistory | undefined): WorkoutExercise {
  const last = history?.lastSets ?? [];
  if (!ex.fresh || !last.length) return ex;
  const seen: Record<string, number> = {};
  const sets = ex.sets.map((s) => {
    const kind = kindOf(s.type);
    const same = last.flatMap((h, i) => (kindOf(h.set_type) === kind ? [i] : []));
    const rank = seen[kind] ?? 0;
    seen[kind] = rank + 1;
    const index = same[Math.min(rank, same.length - 1)];
    if (s.done || index === undefined) return s;
    return { ...s, values: { ...s.values, ...stripEmpty(previousValues(history, index, ex.tracking)) } };
  });
  return { ...ex, sets };
}

/** Ajoute une séance terminée sur l'appareil à ce qu'on sait déjà : utile hors ligne, avant l'envoi. */
function afterWorkout(history: Record<string, ExerciseHistory>, payload: Record<string, unknown>): Record<string, ExerciseHistory> {
  const next = { ...history };
  const seen = new Set<string>();
  for (const ex of (payload.exercises ?? []) as { exercise_id: string; sets: HistorySet[] }[]) {
    const id = ex.exercise_id;
    const known = next[id] ?? { lastSets: [], bestE1rm: null, bestWeight: null };
    const best = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.max(a, b));
    const work = ex.sets.filter((s) => s.set_type !== 'warmup');
    next[id] = {
      lastSets: seen.has(id)
        ? [...known.lastSets, ...ex.sets]
        : ex.sets.map(({ set_type, weight_kg, reps, duration_seconds, distance_m }) => ({ set_type, weight_kg, reps, duration_seconds, distance_m })),
      bestE1rm: work.reduce((m, s) => best(m, estimated1RM(s.weight_kg, s.reps)), known.bestE1rm),
      bestWeight: work.reduce((m, s) => best(m, s.weight_kg), known.bestWeight),
    };
    seen.add(id);
  }
  return next;
}

/** Assez de valeurs pour compter comme une série faite. */
export function isComplete(values: Values, tracking: Tracking): boolean {
  const n = (f: Field) => parseNumber(values[f]);
  switch (tracking) {
    case 'weight_reps':
      return n('weight') !== null && (n('reps') ?? 0) >= 1;
    case 'reps':
      return (n('reps') ?? 0) >= 1;
    case 'duration':
      return (n('seconds') ?? 0) > 0;
    case 'distance_duration':
      return (n('minutes') ?? 0) > 0 || (n('km') ?? 0) > 0;
  }
}

export function setE1rm(s: WorkoutSet): number | null {
  return estimated1RM(parseNumber(s.values.weight), parseNumber(s.values.reps));
}

/** Repère les records : une série validée dont le 1RM estimé dépasse le meilleur connu. */
function withRecords(ex: WorkoutExercise, history: ExerciseHistory | undefined): WorkoutExercise {
  let best = ex.tracking === 'weight_reps' ? (history?.bestE1rm ?? null) : null;
  const sets = ex.sets.map((s) => {
    let record = false;
    if (best !== null && s.done && s.type !== 'warmup') {
      const e = setE1rm(s);
      if (e !== null && e > best + 1e-9) {
        record = true;
        best = e;
      }
    }
    return s.record === record ? s : { ...s, record };
  });
  return { ...ex, sets };
}

function stripEmpty(values: Values): Values {
  const out: Values = {};
  for (const [k, v] of Object.entries(values) as [Field, string | undefined][]) if (v) out[k] = v;
  return out;
}

function newSet(type: SetType = 'normal', values: Values = {}): WorkoutSet {
  return { id: randomUUID(), type, values, done: false };
}

function round(n: number, decimals: number) {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

/**
 * Limites de la base. Une valeur absurde (faute de frappe) ferait refuser toute la séance : on la ramène à la limite,
 * elle reste corrigeable et le reste de la séance est enregistré.
 */
const LIMITS = { weightKg: 9999.99, reps: 1000, seconds: 86400, meters: 9999999.9, sets: 60, exercises: 60 };

/** Ce qui est tapé dans les champs -> colonnes de la base. */
export function columnsOf(values: Values, tracking: Tracking): Omit<HistorySet, 'set_type'> {
  const n = (f: Field) => parseNumber(values[f]);
  const km = n('km');
  const minutes = n('minutes');
  return {
    weight_kg: tracking === 'weight_reps' ? Math.min(LIMITS.weightKg, round(n('weight') ?? 0, 2)) : null,
    reps: tracking === 'weight_reps' || tracking === 'reps' ? Math.min(LIMITS.reps, Math.max(1, Math.round(n('reps') ?? 0))) : null,
    duration_seconds:
      tracking === 'duration'
        ? Math.min(LIMITS.seconds, Math.round(n('seconds') ?? 0))
        : tracking === 'distance_duration' && minutes !== null
          ? Math.min(LIMITS.seconds, Math.round(minutes * 60))
          : null,
    distance_m: tracking === 'distance_duration' && km !== null ? Math.min(LIMITS.meters, round(km * 1000, 1)) : null,
  };
}

/** Chiffre surprenant dans une série, comparé à l'historique et aux séries déjà faites (hors celle-ci). */
export function setDoubt(ex: WorkoutExercise, setId: string, values: Values, history: ExerciseHistory | undefined): Doubt | null {
  const top = (list: (number | null)[]) => Math.max(0, ...list.map((x) => x ?? 0));
  const done = ex.sets.filter((s) => s.done && s.id !== setId);
  return doubtOf(values, ex.tracking, {
    bestWeight: history?.bestWeight ?? null,
    bestReps: history ? top(history.lastSets.map((s) => s.reps)) : null,
    doneWeight: top(done.map((s) => parseNumber(s.values.weight))),
    doneReps: top(done.map((s) => parseNumber(s.values.reps))),
  });
}

function toPayload(w: ActiveWorkout, name: string, now: string) {
  // l'heure du téléphone a pu changer pendant la séance : la fin ne peut pas être avant le début
  const endedAt = Date.parse(now) < Date.parse(w.startedAt) ? w.startedAt : now;
  const exercises = w.exercises
    .map((ex, i) => ({
      id: ex.id,
      exercise_id: ex.exerciseId,
      position: i,
      rest_seconds: ex.restSeconds,
      superset_group: ex.superset ?? null,
      notes: ex.notes.trim() || null,
      sets: ex.sets
        .filter((s) => s.done && isComplete(s.values, ex.tracking))
        .slice(0, LIMITS.sets)
        .map((s) => ({ id: s.id, set_type: s.type, ...columnsOf(s.values, ex.tracking), completed_at: s.completedAt ?? endedAt })),
    }))
    .filter((ex) => ex.sets.length > 0)
    .slice(0, LIMITS.exercises);
  return {
    id: w.id,
    routine_id: w.routineId ?? null,
    name: name.trim().slice(0, 80) || w.name,
    started_at: w.startedAt,
    ended_at: endedAt,
    exercises,
  };
}

function summarize(w: ActiveWorkout, name: string, endedAt: string): FinishedSummary {
  let volume = 0;
  let sets = 0;
  let exercises = 0;
  const exerciseIds: string[] = [];
  const records: FinishedSummary['records'] = [];
  for (const ex of w.exercises) {
    const done = ex.sets.filter((s) => s.done && isComplete(s.values, ex.tracking));
    if (!done.length) continue;
    exercises += 1;
    exerciseIds.push(ex.exerciseId);
    // l'échauffement ne compte pas, comme dans l'historique et les rapports
    sets += done.filter((s) => s.type !== 'warmup').length;
    let best: number | null = null;
    for (const s of done) {
      if (ex.tracking === 'weight_reps' && s.type !== 'warmup') volume += (parseNumber(s.values.weight) ?? 0) * (parseNumber(s.values.reps) ?? 0);
      const e = s.record ? setE1rm(s) : null;
      if (e !== null && (best === null || e > best)) best = e;
    }
    if (best !== null) records.push({ names: ex.names, e1rm: round(best, 1) });
  }
  return { id: w.id, userId: w.userId, name, startedAt: w.startedAt, endedAt, volume, sets, exercises, exerciseIds, records };
}

/** Nouvel exercice dans la séance en cours. */
function newExercise(ex: LibraryExercise, restSeconds: number, sets: WorkoutSet[], notes = ''): WorkoutExercise {
  return {
    id: randomUUID(),
    exerciseId: ex.id,
    names: { fr: ex.name_fr, en: ex.name_en },
    tracking: ex.tracking,
    equipment: ex.equipment,
    restSeconds,
    notes,
    showNotes: false,
    sets,
  };
}

/** envoi en cours ; `again` : une séance a été terminée entre-temps, il faut refaire un tour */
let syncing: Promise<void> | null = null;
let again = false;

/** Le serveur a lu la séance et la refuse. Tout le reste (réseau, connexion expirée, panne) se règle en réessayant. */
const isRefusal = (status: number) => status >= 400 && status < 500 && ![401, 408, 429].includes(status);

/** Taille maximale d'une demande à `exercise_history`. */
const HISTORY_CHUNK = 100;

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useWorkout = create<WorkoutState>()(
  persist(
    (set, get) => {
      const updateExercise = (weId: string, fn: (ex: WorkoutExercise) => WorkoutExercise) =>
        set((state) => {
          if (!state.active) return {};
          return {
            active: {
              ...state.active,
              exercises: state.active.exercises.map((ex) =>
                ex.id === weId ? withRecords({ ...fn(ex), fresh: false }, state.history[ex.exerciseId]) : ex,
              ),
            },
          };
        });

      const updateSet = (weId: string, setId: string, fn: (s: WorkoutSet) => WorkoutSet) =>
        updateExercise(weId, (ex) => ({ ...ex, sets: ex.sets.map((s) => (s.id === setId ? fn(s) : s)) }));

      return {
        active: null,
        rest: null,
        history: {},
        restPrefs: {},
        barPrefs: {},
        pending: [],
        flash: null,
        lastFinished: null,
        askWarmup: false,
        clearAskWarmup: () => set({ askWarmup: false }),
        clearLastFinished: () => set({ lastFinished: null }),

        start: (userId, name) =>
          set({
            active: { id: randomUUID(), userId, name, startedAt: new Date().toISOString(), exercises: [] },
            askWarmup: true,
            rest: null,
            flash: null,
            lastFinished: null,
          }),

        startFromRoutine: (userId, routine, library) => {
          const byId = new Map(library.map((e) => [e.id, e]));
          const exercises: WorkoutExercise[] = [];
          const { history } = get();
          for (const rex of routine.exercises) {
            const ex = byId.get(rex.exerciseId);
            if (!ex) continue; // exercice perso supprimé depuis
            exercises.push({
              id: randomUUID(),
              exerciseId: ex.id,
              names: { fr: ex.name_fr, en: ex.name_en },
              tracking: ex.tracking,
              equipment: ex.equipment,
              restSeconds: rex.restSeconds,
              notes: rex.notes,
              showNotes: false,
              targetReps: rex.sets.find((s) => s.type !== 'warmup' && s.reps)?.reps ?? undefined,
              superset: rex.superset ?? null,
              fresh: true,
              sets: (rex.sets.length ? rex.sets : [null]).map((s) =>
                s ? { ...newSet(s.type, stripEmpty(routineSetValues(s, ex.tracking))), rest: s.rest } : newSet(),
              ),
            });
          }
          // point faible en cours : une ou deux séries de plus pour lui, autant de moins ailleurs
          const zone = activeWeakZone(userId);
          const plan = zone
            ? rebalance<WorkoutSet, WorkoutExercise>(exercises, zone, library, (last) => newSet('normal', { ...last.values }))
            : { items: exercises, change: undefined };
          set({
            active: {
              id: randomUUID(),
              userId,
              name: routine.name,
              startedAt: new Date().toISOString(),
              // un exercice perso supprimé peut casser un superset : on remet les groupes au propre
              exercises: normalizeSupersets(plan.items.map((ex) => withLastTime(ex, history[ex.exerciseId]))),
              routineId: routine.id,
              weakChange: plan.change,
            },
            askWarmup: true,
            rest: null,
            flash: null,
            lastFinished: null,
          });
          void get().loadHistory(exercises.map((e) => e.exerciseId));
        },

        discard: () => set({ active: null, rest: null, askWarmup: false }),

        rename: (name) => set((s) => (s.active ? { active: { ...s.active, name } } : {})),

        addExercises: (list) => {
          const { active, restPrefs, history } = get();
          if (!active) return;
          const added = list.map((ex) => {
            const rest = restPrefs[ex.id] ?? (ex.tracking === 'distance_duration' ? 0 : 90);
            // autant de séries que la dernière fois, déjà remplies
            const last = (history[ex.id]?.lastSets ?? []).filter((h) => kindOf(h.set_type) === 'work');
            const sets = last.length ? last.map(() => newSet()) : [newSet()];
            return withLastTime({ ...newExercise(ex, rest, sets), fresh: true }, history[ex.id]);
          });
          set({ active: { ...active, exercises: [...active.exercises, ...added] } });
          void get().loadHistory(list.map((ex) => ex.id));
        },

        removeExercise: (weId) =>
          set((s) =>
            s.active
              ? { active: { ...s.active, exercises: normalizeSupersets(s.active.exercises.filter((ex) => ex.id !== weId)) } }
              : {},
          ),

        moveExercise: (weId, delta) =>
          set((s) => {
            if (!s.active) return {};
            const list = [...s.active.exercises];
            const i = list.findIndex((ex) => ex.id === weId);
            const j = i + delta;
            if (i < 0 || j < 0 || j >= list.length) return {};
            [list[i], list[j]] = [list[j], list[i]];
            return { active: { ...s.active, exercises: normalizeSupersets(list) } };
          }),

        linkNext: (weId) =>
          set((s) => {
            if (!s.active) return {};
            const i = s.active.exercises.findIndex((ex) => ex.id === weId);
            return { active: { ...s.active, exercises: linkWithNext(s.active.exercises, i) } };
          }),

        addTechnique: (weId, id, lang) =>
          updateExercise(weId, (ex) => {
            const res = applyTechnique(id, ex, lang, newSet);
            return { ...ex, sets: res.sets, notes: res.notes, targetReps: res.reps ?? ex.targetReps };
          }),

        addPartner: (weId, ex, place, note) => {
          const { active, history } = get();
          const i = active?.exercises.findIndex((e) => e.id === weId) ?? -1;
          if (!active || i < 0) return;
          const base = active.exercises[i];
          // même nombre de séries que l'exercice d'origine, pour les enchaîner une à une
          const count = Math.max(1, base.sets.filter((s) => !s.done && s.type === 'normal').length);
          const partner = withLastTime(
            { ...newExercise(ex, base.restSeconds, Array.from({ length: count }, () => newSet()), note), fresh: true },
            history[ex.id],
          );
          const list = [...active.exercises];
          const at = place === 'before' ? i : i + 1;
          // au milieu d'un groupe, le nouvel exercice en fait partie ; sinon il en crée un
          list.splice(at, 0, { ...partner, superset: base.superset ?? null });
          set({ active: { ...active, exercises: linkWithNext(list, Math.min(i, at)) } });
          void get().loadHistory([ex.id]);
        },

        addHundred: (ex, lang) => {
          const { active } = get();
          if (!active) return;
          const added = newExercise(ex, 0, [newSet('normal', { reps: '100' })], techniqueById('hundred').note?.[lang] ?? '');
          set({ active: { ...active, exercises: [...active.exercises, added] } });
          void get().loadHistory([ex.id]);
        },

        unlink: (weId) =>
          set((s) => {
            if (!s.active) return {};
            const i = s.active.exercises.findIndex((ex) => ex.id === weId);
            return { active: { ...s.active, exercises: unlinkSuperset(s.active.exercises, i) } };
          }),

        setNotes: (weId, notes) => updateExercise(weId, (ex) => ({ ...ex, notes: notes.slice(0, 500) })),
        toggleNotes: (weId) => updateExercise(weId, (ex) => ({ ...ex, showNotes: !ex.showNotes })),

        setRest: (weId, seconds, setId) => {
          const ex = get().active?.exercises.find((e) => e.id === weId);
          if (!ex) return;
          const index = setId ? ex.sets.findIndex((s) => s.id === setId) : null;
          if (index === -1) return;
          updateExercise(weId, (e) => withRest(e, index, seconds));
          // réglé pour toutes les séries : gardé pour la prochaine fois qu'on ajoute cet exercice
          if (index === null) set((s) => ({ restPrefs: { ...s.restPrefs, [ex.exerciseId]: seconds } }));
        },

        setBar: (exerciseId, kg) => set((s) => ({ barPrefs: { ...s.barPrefs, [exerciseId]: kg } })),

        addSet: (weId) =>
          updateExercise(weId, (ex) => {
            const last = ex.sets[ex.sets.length - 1];
            // la nouvelle série reprend les valeurs et le repos de la précédente, comme sur un carnet
            const values = last ? { ...last.values } : {};
            return { ...ex, sets: [...ex.sets, { ...newSet('normal', values), rest: last?.rest }] };
          }),

        removeSet: (weId, setId) => updateExercise(weId, (ex) => ({ ...ex, sets: ex.sets.filter((s) => s.id !== setId) })),

        setType: (weId, setId, type) => updateSet(weId, setId, (s) => ({ ...s, type })),

        setValue: (weId, setId, field, value) =>
          updateExercise(weId, (ex) => {
            const at = ex.sets.findIndex((s) => s.id === setId);
            if (at < 0) return ex;
            const next = value.slice(0, 7);
            const before = ex.sets[at].values[field] ?? '';
            // ce qu'on tape remplit aussi les séries suivantes, tant qu'elles étaient vides ou identiques
            const follows = (s: WorkoutSet, i: number) =>
              i > at && !s.done && kindOf(s.type) === 'work' && kindOf(ex.sets[at].type) === 'work' && (s.values[field] || before) === before;
            return {
              ...ex,
              sets: ex.sets.map((s, i) => {
                if (i !== at && !follows(s, i)) return s;
                const values = { ...s.values, [field]: next };
                if (i !== at) return { ...s, values };
                // série déjà faite qu'on corrige : plus validée tant qu'il manque un chiffre ou qu'il est à confirmer
                const ok = isComplete(values, ex.tracking) && !setDoubt(ex, s.id, values, get().history[ex.exerciseId]);
                return { ...s, values, done: !!s.completedAt && ok };
              }),
            };
          }),

        applyTarget: (weId, weight, reps) =>
          updateExercise(weId, (ex) => {
            const step = weightStep(ex.equipment);
            let dropWeight = weight;
            return {
              ...ex,
              sets: ex.sets.map((s) => {
                // série de 100 : la charge de travail ne s'y applique pas
                if (s.done || s.type === 'warmup' || (parseNumber(s.values.reps) ?? 0) >= 50) return s;
                if (s.type === 'drop') {
                  // dégressive : 20 % de moins à chaque baisse
                  dropWeight = round(Math.max(step, Math.round((dropWeight * 0.8) / step) * step), 2);
                  return { ...s, values: { ...s.values, weight: String(dropWeight) } };
                }
                return { ...s, values: { ...s.values, weight: String(weight), reps: String(reps) } };
              }),
            };
          }),

        addWarmup: (weId, warmups) =>
          updateExercise(weId, (ex) => {
            const kept = ex.sets.filter((s) => s.done || s.type !== 'warmup');
            const fresh = warmups.map((w) => newSet('warmup', { weight: String(w.weight), reps: String(w.reps) }));
            // après les échauffements déjà validés, avant tout le reste
            const firstOther = kept.findIndex((s) => s.type !== 'warmup');
            const at = firstOther === -1 ? kept.length : firstOther;
            return { ...ex, sets: [...kept.slice(0, at), ...fresh, ...kept.slice(at)] };
          }),

        toggleDone: (weId, setId) => {
          const { active, history } = get();
          const ex = active?.exercises.find((e) => e.id === weId);
          const index = ex?.sets.findIndex((s) => s.id === setId) ?? -1;
          if (!ex || index < 0) return false;
          const current = ex.sets[index];

          if (current.done) {
            updateSet(weId, setId, (s) => ({ ...s, done: false, completedAt: undefined }));
            return true;
          }

          // case vide : on prend la valeur de la dernière fois, affichée en gris
          const prev = previousValues(history[ex.exerciseId], index, ex.tracking);
          const values: Values = { ...current.values };
          for (const f of FIELDS[ex.tracking]) if (!values[f]?.trim() && prev[f]) values[f] = prev[f];
          if (!isComplete(values, ex.tracking)) return false;

          updateSet(weId, setId, (s) => ({ ...s, values, done: true, completedAt: new Date().toISOString() }));
          // superset : on enchaîne avec l'exercice suivant du groupe, le repos vient après le dernier
          // dégressive : pas de repos avant la baisse de charge
          const next = ex.sets[index + 1];
          const dropNext = next?.type === 'drop' && !next.done;
          if (dropNext || (active && chainsToNext(active.exercises, active.exercises.indexOf(ex)))) {
            set({ rest: null });
          } else {
            const seconds = restAfter(ex, current);
            set({ rest: seconds > 0 ? { endsAt: Date.now() + seconds * 1000, total: seconds } : null });
          }
          return true;
        },

        adjustRest: (delta) =>
          set((s) => {
            if (!s.rest) return {};
            const endsAt = s.rest.endsAt + delta * 1000;
            if (endsAt <= Date.now()) return { rest: null };
            return { rest: { endsAt, total: Math.max(1, s.rest.total + delta) } };
          }),

        skipRest: () => set({ rest: null }),

        loadHistory: async (exerciseIds) => {
          const ids = [...new Set(exerciseIds)];
          if (!ids.length) return;
          const chunks = Array.from({ length: Math.ceil(ids.length / HISTORY_CHUNK) }, (_, i) =>
            ids.slice(i * HISTORY_CHUNK, (i + 1) * HISTORY_CHUNK),
          );
          const results = await Promise.all(chunks.map((c) => supabase.rpc('exercise_history', { p_exercise_ids: c })));
          if (results.some((r) => r.error || !r.data)) return; // hors ligne : on garde ce qu'on avait
          let next = { ...get().history };
          for (const row of results.flatMap((r) => r.data) as {
            exercise_id: string;
            last_sets: HistorySet[] | null;
            best_e1rm: number | null;
            best_weight: number | null;
          }[]) {
            next[row.exercise_id] = {
              lastSets: row.last_sets ?? [],
              bestE1rm: row.best_e1rm === null ? null : Number(row.best_e1rm),
              bestWeight: row.best_weight === null ? null : Number(row.best_weight),
            };
          }
          // une séance pas encore envoyée est plus récente que ce que le serveur connaît
          for (const p of get().pending) next = afterWorkout(next, p.payload);
          const known = next;
          const asked = new Set(ids);
          set((s) => ({
            history: known,
            active: s.active
              ? {
                  ...s.active,
                  // un exercice ajouté pendant le chargement attend sa propre réponse
                  exercises: s.active.exercises.map((ex) =>
                    asked.has(ex.exerciseId)
                      ? withRecords({ ...withLastTime(ex, known[ex.exerciseId]), fresh: false }, known[ex.exerciseId])
                      : ex,
                  ),
                }
              : null,
          }));
        },

        keepGoing: () => set((s) => (s.active ? { active: { ...s.active, keptAt: new Date().toISOString() } } : {})),

        finish: (name, endedAt) => {
          const { active } = get();
          if (!active) return { ok: false, reason: 'nothing' };
          const payload = toPayload(active, name, endedAt ?? new Date().toISOString());
          if (!payload.exercises.length) return { ok: false, reason: 'nothing' };
          // cycle : garde les séries d'avant la décharge pour reprendre ensuite au bon niveau
          const history = get().history;
          const before: Record<string, HistorySet[]> = {};
          for (const ex of active.exercises) before[ex.exerciseId] = history[ex.exerciseId]?.lastSets ?? [];
          useCycle.getState().noteWorkout(
            active.userId,
            payload.exercises.map((e) => e.exercise_id),
            before,
          );
          set((s) => ({
            active: null,
            rest: null,
            pending: [...s.pending, { userId: active.userId, payload }],
            history: afterWorkout(s.history, payload),
            flash: null,
            lastFinished: summarize(active, payload.name, payload.ended_at),
          }));
          void get()
            .sync(active.userId)
            .then(() =>
              set((s) => ({ flash: s.pending.some((p) => p.payload.id === payload.id) ? 'savedOffline' : 'saved' })),
            );
          return { ok: true };
        },

        sync: (userId) => {
          if (syncing) {
            again = true;
            return syncing;
          }
          /** Un tour de file. Renvoie false s'il vaut mieux attendre (hors ligne, panne). */
          const pass = async () => {
            for (const item of get().pending.filter((p) => p.userId === userId)) {
              const { error, status } = await supabase.rpc('save_workout', { p: item.payload });
              if (error) {
                set((s) => ({
                  pending: s.pending.map((p) => (p.payload.id === item.payload.id ? { ...p, lastError: error.message } : p)),
                }));
                // une séance refusée ne doit pas bloquer les suivantes
                if (isRefusal(status)) continue;
                return false;
              }
              set((s) => ({ pending: s.pending.filter((p) => p.payload.id !== item.payload.id) }));
            }
            return true;
          };
          syncing = (async () => {
            try {
              do {
                again = false;
              } while ((await pass()) && again);
            } finally {
              syncing = null;
            }
            // nouvelles séries de référence et records pour la prochaine séance
            const ids = Object.keys(get().history);
            if (ids.length) void get().loadHistory(ids);
          })();
          return syncing;
        },

        clearFlash: () => set({ flash: null }),
      };
    },
    {
      name: 'djym-workout',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ active, rest, history, restPrefs, barPrefs, pending, lastFinished }) => ({
        active,
        rest,
        history,
        restPrefs,
        barPrefs,
        pending,
        lastFinished,
      }),
    },
  ),
);

/** Poids de la barre pour cet exercice, dans l'unité choisie. */
export function useBar(exerciseId: string): number {
  const unit = usePrefs((s) => s.weightUnit);
  const kg = useWorkout((s) => s.barPrefs[exerciseId]);
  return kg === undefined ? BAR_WEIGHT[unit] : toUnit(kg, unit);
}
