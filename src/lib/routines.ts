/**
 * Routines de l'utilisateur (20 max, limite vérifiée dans la base).
 * La liste est gardée sur l'appareil pour pouvoir lancer une séance depuis une routine sans réseau.
 * Créer, modifier ou supprimer une routine demande le réseau.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { ensureExercises, type Tracking } from '@/lib/exercises';
import { supabase } from '@/lib/supabase';
import { parseNumber } from '@/lib/workout-math';
import type { Field, SetType, Values } from '@/lib/workout-store';

export const MAX_ROUTINES = 20;
/** la base en accepte 50, mais avec 20 routines on n'en a pas besoin de plus */
export const MAX_FOLDERS = 10;
export const MAX_ROUTINE_EXERCISES = 40;
export const MAX_ROUTINE_SETS = 30;

export type RoutineSet = {
  type: SetType;
  weight: number | null;
  reps: number | null;
  /** durée cible en secondes (exercices chronométrés et cardio) */
  seconds: number | null;
  /** repos après cette série ; absent : celui de l'exercice */
  rest?: number | null;
};

export type RoutineExercise = {
  id: string;
  exerciseId: string;
  restSeconds: number;
  notes: string;
  sets: RoutineSet[];
  /** groupe de superset ou de circuit */
  superset?: number | null;
};

export type Routine = {
  id: string;
  name: string;
  notes: string;
  /** dossier où elle est rangée */
  folderId?: string | null;
  exercises: RoutineExercise[];
};

export type Folder = { id: string; name: string };

/** Champs cibles saisis dans l'éditeur. Pas de distance cible : la base ne stocke qu'une durée. */
export const ROUTINE_FIELDS: Record<Tracking, Field[]> = {
  weight_reps: ['weight', 'reps'],
  reps: ['reps'],
  duration: ['seconds'],
  distance_duration: ['minutes'],
};

const str = (n: number | null) => (n === null ? undefined : String(n));

/** Série cible -> valeurs texte (éditeur de routine, séance pré-remplie). */
export function routineSetValues(s: RoutineSet, tracking: Tracking): Values {
  switch (tracking) {
    case 'weight_reps':
      return { weight: str(s.weight), reps: str(s.reps) };
    case 'reps':
      return { reps: str(s.reps) };
    case 'duration':
      return { seconds: str(s.seconds) };
    case 'distance_duration':
      return { minutes: s.seconds === null ? undefined : String(Math.round(s.seconds / 6) / 10) };
  }
}

/** Valeurs texte -> série cible. Une case vide reste vide (« – » dans la séance). */
export function valuesToRoutineSet(type: SetType, values: Values, tracking: Tracking): RoutineSet {
  const n = (f: Field) => parseNumber(values[f]);
  const minutes = n('minutes');
  return {
    type,
    weight: tracking === 'weight_reps' ? clamp(n('weight'), 0, 9999, 2) : null,
    reps: tracking === 'weight_reps' || tracking === 'reps' ? clamp(n('reps'), 0, 1000, 0) : null,
    seconds:
      tracking === 'duration'
        ? clamp(n('seconds'), 0, 86400, 0)
        : tracking === 'distance_duration' && minutes !== null
          ? clamp(minutes * 60, 0, 86400, 0)
          : null,
  };
}

function clamp(v: number | null, min: number, max: number, decimals: number): number | null {
  if (v === null) return null;
  const f = 10 ** decimals;
  return Math.round(Math.min(max, Math.max(min, v)) * f) / f;
}

/** Type de suivi deviné d'après les séries, quand l'exercice est introuvable : ses valeurs cibles ne sont pas perdues. */
export function guessTracking(sets: RoutineSet[]): Tracking {
  if (sets.some((s) => s.weight !== null)) return 'weight_reps';
  if (sets.some((s) => s.seconds !== null)) return 'duration';
  return sets.some((s) => s.reps !== null) ? 'reps' : 'weight_reps';
}

/** Copie avec de nouveaux id (dupliquer une routine). */
export function copyRoutine(r: Routine, name: string): Routine {
  return {
    ...r,
    id: randomUUID(),
    name,
    folderId: null, // elle est rangée après son enregistrement
    exercises: r.exercises.map((ex) => ({ ...ex, id: randomUUID(), sets: ex.sets.map((s) => ({ ...s })) })),
  };
}

export type SaveError = 'limit' | 'offline' | 'generic';
type SaveResult = { ok: true } | { ok: false; error: SaveError };

type Row = {
  id: string;
  name: string;
  notes: string | null;
  folder_id: string | null;
  routine_exercises: {
    id: string;
    exercise_id: string;
    position: number;
    rest_seconds: number | null;
    notes: string | null;
    superset_group: number | null;
    routine_sets: {
      position: number;
      set_type: SetType;
      target_weight_kg: number | null;
      target_reps: number | null;
      target_duration_seconds: number | null;
      rest_seconds: number | null;
    }[];
  }[];
};

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;
const num = (v: number | string | null) => (v === null ? null : Number(v));

function fromRow(r: Row): Routine {
  return {
    id: r.id,
    name: r.name,
    notes: r.notes ?? '',
    folderId: r.folder_id,
    exercises: [...r.routine_exercises].sort(byPosition).map((ex) => ({
      id: ex.id,
      exerciseId: ex.exercise_id,
      restSeconds: ex.rest_seconds ?? 0,
      notes: ex.notes ?? '',
      superset: ex.superset_group,
      sets: [...ex.routine_sets].sort(byPosition).map((s) => ({
        type: s.set_type,
        weight: num(s.target_weight_kg),
        reps: num(s.target_reps),
        seconds: num(s.target_duration_seconds),
        rest: s.rest_seconds,
      })),
    })),
  };
}

function toPayload(r: Routine) {
  return {
    id: r.id,
    name: r.name.trim().slice(0, 80),
    notes: r.notes.trim().slice(0, 1000) || null,
    exercises: r.exercises.map((ex) => ({
      id: ex.id,
      exercise_id: ex.exerciseId,
      rest_seconds: ex.restSeconds,
      notes: ex.notes.trim().slice(0, 500) || null,
      superset_group: ex.superset ?? null,
      sets: ex.sets.map((s) => ({
        set_type: s.type,
        target_weight_kg: s.weight,
        target_reps: s.reps,
        target_duration_seconds: s.seconds,
        rest_seconds: s.rest ?? null,
      })),
    })),
  };
}

function saveError(message: string | undefined): SaveError {
  if (message?.includes('routine_limit_reached')) return 'limit';
  if (!message || /fetch|network|Failed to fetch|timeout/i.test(message)) return 'offline';
  return 'generic';
}

type State = {
  userId: string | null;
  routines: Routine[];
  folders: Folder[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: (userId: string) => Promise<void>;
  save: (userId: string, routine: Routine) => Promise<SaveResult>;
  remove: (userId: string, id: string) => Promise<boolean>;
  addFolder: (name: string) => Promise<Folder | null>;
  renameFolder: (id: string, name: string) => Promise<boolean>;
  /** Les routines du dossier restent, sans dossier. */
  removeFolder: (id: string) => Promise<boolean>;
  moveTo: (routineId: string, folderId: string | null) => Promise<boolean>;
};

const folderName = (name: string) => name.trim().slice(0, 50);

const SELECT =
  'id, name, notes, folder_id, routine_exercises (id, exercise_id, position, rest_seconds, notes, superset_group, ' +
  'routine_sets (position, set_type, target_weight_kg, target_reps, target_duration_seconds, rest_seconds))';

/** Routines et dossiers du compte, lus sur le serveur (export). Null si une lecture échoue. */
export async function fetchRoutines(): Promise<{ routines: Routine[]; folders: Folder[] } | null> {
  const [routines, folders] = await Promise.all([
    supabase.from('routines').select(SELECT).order('position').order('created_at'),
    supabase.from('routine_folders').select('id, name').order('position').order('created_at'),
  ]);
  if (routines.error || !routines.data || folders.error || !folders.data) return null;
  return { routines: (routines.data as unknown as Row[]).map(fromRow), folders: folders.data };
}

export const useRoutines = create<State>()(
  persist(
    (set, get) => ({
      userId: null,
      routines: [],
      folders: [],
      status: 'idle',

      load: async (userId) => {
        // autre compte sur le même appareil : on ne montre pas ses routines
        if (get().userId !== userId) set({ userId, routines: [], folders: [] });
        set({ status: 'loading' });
        const [{ data, error }, folders] = await Promise.all([
          supabase.from('routines').select(SELECT).order('position').order('created_at'),
          supabase.from('routine_folders').select('id, name').order('position').order('created_at'),
        ]);
        if (error || !data) {
          set({ status: get().routines.length ? 'ready' : 'error' });
          return;
        }
        const routines = (data as unknown as Row[]).map(fromRow);
        set((s) => ({ routines, folders: folders.data ?? s.folders, status: 'ready' }));
        void ensureExercises(routines.flatMap((r) => r.exercises.map((ex) => ex.exerciseId)));
      },

      save: async (userId, routine) => {
        const { error } = await supabase.rpc('save_routine', { p: toPayload(routine) });
        if (error) return { ok: false, error: saveError(error.message) };
        set((s) => {
          const exists = s.routines.some((r) => r.id === routine.id);
          return {
            userId,
            routines: exists ? s.routines.map((r) => (r.id === routine.id ? routine : r)) : [...s.routines, routine],
          };
        });
        return { ok: true };
      },

      remove: async (userId, id) => {
        const { error } = await supabase.from('routines').delete().eq('id', id);
        if (error) return false;
        set((s) => ({ userId, routines: s.routines.filter((r) => r.id !== id) }));
        return true;
      },

      addFolder: async (name) => {
        const { data, error } = await supabase
          .from('routine_folders')
          .insert({ name: folderName(name), position: get().folders.length })
          .select('id, name')
          .single();
        if (error || !data) return null;
        set((s) => ({ folders: [...s.folders, data] }));
        return data;
      },

      renameFolder: async (id, name) => {
        const { error } = await supabase.from('routine_folders').update({ name: folderName(name) }).eq('id', id);
        if (error) return false;
        set((s) => ({ folders: s.folders.map((f) => (f.id === id ? { ...f, name: folderName(name) } : f)) }));
        return true;
      },

      removeFolder: async (id) => {
        const { error } = await supabase.from('routine_folders').delete().eq('id', id);
        if (error) return false;
        set((s) => ({
          folders: s.folders.filter((f) => f.id !== id),
          routines: s.routines.map((r) => (r.folderId === id ? { ...r, folderId: null } : r)),
        }));
        return true;
      },

      moveTo: async (routineId, folderId) => {
        const { error } = await supabase.from('routines').update({ folder_id: folderId }).eq('id', routineId);
        if (error) return false;
        set((s) => ({ routines: s.routines.map((r) => (r.id === routineId ? { ...r, folderId } : r)) }));
        return true;
      },
    }),
    {
      name: 'djym-routines',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, routines, folders }) => ({ userId, routines, folders }),
    },
  ),
);

/** Routines du compte connecté uniquement. */
export function useUserRoutines(userId: string | undefined) {
  return useRoutines((s) => (userId && s.userId === userId ? s.routines : EMPTY));
}
const EMPTY: Routine[] = [];

export function useUserFolders(userId: string | undefined) {
  return useRoutines((s) => (userId && s.userId === userId ? s.folders : NO_FOLDERS));
}
const NO_FOLDERS: Folder[] = [];
