import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { supabase } from '@/lib/supabase';

export type Tracking = 'weight_reps' | 'reps' | 'duration' | 'distance_duration';

export type LibraryExercise = {
  id: string;
  name_fr: string;
  name_en: string;
  primary_muscle: string;
  secondary_muscles: string[];
  equipment: string;
  tracking: Tracking;
  owner_id: string | null;
  /** illustrations (chemins dans public/exercise-media), voir mediaUrls */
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

export const useExerciseLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      exercises: [],
      loadedAt: null,
      status: 'idle',
      load: async (force = false) => {
        const { loadedAt, status, exercises } = get();
        if (status === 'loading') return;
        if (!force && exercises.length && loadedAt && Date.now() - loadedAt < MAX_AGE_MS) return;
        set({ status: 'loading' });
        const all: LibraryExercise[] = [];
        for (let from = 0; ; from += PAGE) {
          const { data, error } = await supabase
            .from('exercises')
            .select('id, name_fr, name_en, primary_muscle, secondary_muscles, equipment, tracking, owner_id, media_paths')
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
      },
    }),
    {
      name: 'djym-exercise-library',
      version: 2, // v2 : ajout de media_paths, on recharge la bibliothèque
      migrate: () => ({ exercises: [], loadedAt: null }),
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ exercises, loadedAt }) => ({ exercises, loadedAt }),
    },
  ),
);

export function exerciseName(ex: { name_fr: string; name_en: string }, lang: string): string {
  return lang.startsWith('fr') ? ex.name_fr : ex.name_en;
}

/** Minuscules sans accents, pour chercher « developpe » et trouver « Développé ». */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** Les illustrations sont servies par le site (public/exercise-media). Sur mobile, depuis djym.app. */
const MEDIA_BASE = Platform.OS === 'web' ? '/exercise-media/' : 'https://djym.app/exercise-media/';
const MEDIA_PATH = /^everkinetic\/\d{4}-(relaxation|tension)\.svg$/;

export function mediaUrls(ex: { media_paths?: string[] | null } | undefined): string[] {
  return (ex?.media_paths ?? []).filter((p) => MEDIA_PATH.test(p)).map((p) => MEDIA_BASE + p);
}

/** Exercice de la bibliothèque à partir de son id (null si la bibliothèque n'est pas encore chargée). */
export function useLibraryExercise(id: string | undefined): LibraryExercise | undefined {
  return useExerciseLibrary((s) => (id ? s.exercises.find((e) => e.id === id) : undefined));
}
