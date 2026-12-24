import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { BASE_URL } from '@/constants/base-url';
import { ART_PAIR, ART_STILL } from '@/lib/exercise-art';
import { supabase } from '@/lib/supabase';

export type Tracking = 'weight_reps' | 'reps' | 'duration' | 'distance_duration';

export type LibraryExercise = {
  id: string;
  /** identifiant stable des exercices de la bibliothèque (null pour un exercice perso) */
  slug: string | null;
  name_fr: string;
  name_en: string;
  primary_muscle: string;
  secondary_muscles: string[];
  equipment: string;
  tracking: Tracking;
  owner_id: string | null;
  /** dessins d'Everkinetic (chemins dans public/exercise-media), voir mediaUrls */
  media_paths: string[];
};

/** Ordre des filtres par muscle dans le sélecteur d'exercices. */
export const MUSCLE_FILTERS = [
  'chest', 'back', 'lats', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs',
  'quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors',
  'traps', 'lower_back', 'neck', 'full_body', 'cardio', 'other',
] as const;

const PAGE = 1000;
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;

type LibraryState = {
  exercises: LibraryExercise[];
  loadedAt: number | null;
  status: 'idle' | 'loading' | 'error';
  /** Charge la bibliothèque (gardée sur l'appareil pour marcher hors ligne). */
  load: (force?: boolean) => Promise<void>;
};

/** chargement en cours : ceux qui en ont besoin attendent le même */
let loading: Promise<void> | null = null;

export const useExerciseLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      exercises: [],
      loadedAt: null,
      status: 'idle',
      load: (force = false) => {
        const { loadedAt, exercises } = get();
        if (loading) return loading;
        if (!force && exercises.length && loadedAt && Date.now() - loadedAt < MAX_AGE_MS) return Promise.resolve();
        loading = (async () => {
          set({ status: 'loading' });
          const all: LibraryExercise[] = [];
          for (let from = 0; ; from += PAGE) {
            const { data, error } = await supabase
              .from('exercises')
              .select('id, slug, name_fr, name_en, primary_muscle, secondary_muscles, equipment, tracking, owner_id, media_paths')
              .order('id')
              .range(from, from + PAGE - 1);
            if (error) {
              set({ status: 'error' });
              return;
            }
            all.push(...(data as LibraryExercise[]));
            if (data.length < PAGE) break;
          }
          set({ exercises: all, loadedAt: Date.now(), status: 'idle' });
        })().finally(() => {
          loading = null;
        });
        return loading;
      },
    }),
    {
      name: 'djym-exercise-library',
      version: 3, // v2 : media_paths, v3 : slug ; on recharge la bibliothèque
      migrate: () => ({ exercises: [], loadedAt: null }),
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ exercises, loadedAt }) => ({ exercises, loadedAt }),
    },
  ),
);

/** exercices introuvables même après un rechargement : on ne les redemande pas à chaque écran */
const notFound = new Set<string>();

/**
 * S'assure de connaître ces exercices. La bibliothèque est gardée 7 jours : un exercice perso créé sur un autre
 * appareil n'y est pas encore, et sans lui une routine perdrait une ligne. Recharge seulement s'il en manque.
 */
export async function ensureExercises(ids: Iterable<string>): Promise<void> {
  const wanted = [...new Set(ids)];
  const missing = () => {
    const known = new Set(useExerciseLibrary.getState().exercises.map((e) => e.id));
    return wanted.filter((id) => !known.has(id) && !notFound.has(id));
  };
  if (loading) await loading;
  if (!missing().length) return;
  await useExerciseLibrary.getState().load(true);
  if (useExerciseLibrary.getState().status === 'idle') for (const id of missing()) notFound.add(id);
}

export function exerciseName(ex: { name_fr: string; name_en: string }, lang: string): string {
  return lang.startsWith('fr') ? ex.name_fr : ex.name_en;
}

/** Minuscules sans accents, pour chercher « developpe » et trouver « Développé ». */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** Les illustrations sont servies par le site (public/exercise-media). Sur mobile, depuis djym.app. */
const MEDIA_BASE = Platform.OS === 'web' ? `${BASE_URL}/exercise-media/` : 'https://djym.app/app/exercise-media/';
const MEDIA_PATH = /^everkinetic\/\d{4}-(relaxation|tension)\.svg$/;

/** Images d'un exercice : celles de djym si elles existent, sinon le dessin d'Everkinetic. */
export function mediaUrls(ex: { slug?: string | null; media_paths?: string[] | null } | undefined): string[] {
  const slug = ex?.slug;
  if (slug && ART_PAIR.has(slug)) return ['start', 'end'].map((frame) => `${MEDIA_BASE}djym/${slug}-${frame}.webp`);
  if (slug && ART_STILL.has(slug)) return [`${MEDIA_BASE}djym/${slug}-start.webp`];
  return (ex?.media_paths ?? []).filter((p) => MEDIA_PATH.test(p)).map((p) => MEDIA_BASE + p);
}

/** Dessin au trait d'Everkinetic : noir sur blanc, à créditer (CC BY-SA). */
export function isLineDrawing(url: string | undefined): boolean {
  return !!url?.endsWith('.svg');
}

/** Exercice de la bibliothèque à partir de son id (null si la bibliothèque n'est pas encore chargée). */
export function useLibraryExercise(id: string | undefined): LibraryExercise | undefined {
  return useExerciseLibrary((s) => (id ? s.exercises.find((e) => e.id === id) : undefined));
}

export const EQUIPMENT_LIST = ['barbell', 'dumbbell', 'machine', 'cable', 'kettlebell', 'bodyweight', 'band', 'other'] as const;
export const TRACKINGS: Tracking[] = ['weight_reps', 'reps', 'duration', 'distance_duration'];

export type ExerciseFilter = { query: string; muscle: string | null; equipment?: string | null; mineOnly?: boolean; only?: ReadonlySet<string> | null };

/** Recherche sans accents (tous les mots doivent apparaître) + filtres, triée par nom. */
export function searchExercises(list: LibraryExercise[], f: ExerciseFilter, lang: string): LibraryExercise[] {
  const words = normalize(f.query.trim()).split(/\s+/).filter(Boolean);
  return list
    .filter((ex) => !f.muscle || ex.primary_muscle === f.muscle)
    .filter((ex) => !f.equipment || ex.equipment === f.equipment)
    .filter((ex) => !f.mineOnly || ex.owner_id !== null)
    .filter((ex) => !f.only || (!!ex.slug && f.only.has(ex.slug)))
    .filter((ex) => {
      if (!words.length) return true;
      const hay = normalize(`${ex.name_fr} ${ex.name_en}`);
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => exerciseName(a, lang).localeCompare(exerciseName(b, lang), lang));
}

export type CustomExerciseInput = {
  name: string;
  primary_muscle: string;
  secondary_muscles: string[];
  equipment: string;
  tracking: Tracking;
};

const COLUMNS = 'id, name_fr, name_en, primary_muscle, secondary_muscles, equipment, tracking, owner_id, media_paths';

/** Crée ou modifie un exercice perso. Le même nom sert en français et en anglais. */
export async function saveCustomExercise(
  userId: string,
  input: CustomExerciseInput,
  id?: string,
): Promise<{ ok: true; exercise: LibraryExercise } | { ok: false; offline: boolean }> {
  const name = input.name.trim().slice(0, 80);
  const row = {
    name_fr: name,
    name_en: name,
    primary_muscle: input.primary_muscle,
    secondary_muscles: input.secondary_muscles.filter((m) => m !== input.primary_muscle),
    equipment: input.equipment,
    tracking: input.tracking,
  };
  const query = id
    ? supabase.from('exercises').update(row).eq('id', id).select(COLUMNS).single()
    : supabase.from('exercises').insert({ ...row, owner_id: userId }).select(COLUMNS).single();
  const { data, error } = await query;
  if (error || !data) return { ok: false, offline: !error || /fetch|network/i.test(error.message) };
  const exercise = data as LibraryExercise;
  useExerciseLibrary.setState((s) => ({
    exercises: id ? s.exercises.map((e) => (e.id === id ? exercise : e)) : [...s.exercises, exercise],
  }));
  return { ok: true, exercise };
}

/** Supprime un exercice perso. Refusé par la base s'il sert déjà dans une séance ou une routine. */
export async function deleteCustomExercise(id: string): Promise<'ok' | 'used' | 'error'> {
  const { error } = await supabase.from('exercises').delete().eq('id', id);
  if (error) return error.code === '23503' ? 'used' : 'error';
  useExerciseLibrary.setState((s) => ({ exercises: s.exercises.filter((e) => e.id !== id) }));
  return 'ok';
}
