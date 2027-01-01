/** Réglages gardés sur l'appareil. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Language } from '@/i18n';
import type { TrainingGoal } from '@/lib/progression';
import type { WeightUnit } from '@/lib/units';

/** Ce qui s'efface en glissant : chaque genre a son message, qu'on peut masquer. */
export type DeleteKind =
  | 'routine' | 'folder' | 'routineExercise' | 'routineSet' | 'workoutExercise' | 'workoutSet' | 'workout'
  | 'exercise' | 'measure' | 'meal' | 'planned' | 'recipe' | 'shake' | 'ingredient' | 'supplement';

/** thème : celui du téléphone, ou toujours le même */
export const THEME_MODES = ['auto', 'light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

type Prefs = {
  /** lu aussi par public/boot.js, avant que l'app démarre */
  themeMode: ThemeMode;
  setThemeMode: (m: ThemeMode) => void;
  /** objectif de séances par semaine (barre de Progrès) */
  weeklyGoal: number;
  setWeeklyGoal: (n: number) => void;
  /** langue choisie dans le profil ; null = langue du téléphone */
  language: Language | null;
  setLanguage: (l: Language) => void;
  /** objectif d'entraînement : règle la fourchette de répétitions des charges suggérées */
  trainingGoal: TrainingGoal;
  setTrainingGoal: (g: TrainingGoal) => void;
  /** kilos ou livres, à l'écran et au clavier (tout est enregistré en kg) */
  weightUnit: WeightUnit;
  /** compte dont l'unité choisie hors ligne n'est pas encore dans le profil */
  unitPendingFor: string | null;
  /** proposer l'échauffement au lancement d'une séance, et les étirements à la fin */
  warmupPrompt: boolean;
  stretchPrompt: boolean;
  setPrompt: (kind: 'warmupPrompt' | 'stretchPrompt', on: boolean) => void;
  /** « Ne plus afficher ce message » avant de supprimer */
  skipDelete: Partial<Record<DeleteKind, boolean>>;
  muteDelete: (kind: DeleteKind) => void;
  resetDelete: () => void;
  /** message « Installe djym depuis Safari » masqué sur l'écran Séances */
  hideInstall: boolean;
  dismissInstall: () => void;
};

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      themeMode: 'auto',
      setThemeMode: (themeMode) => set({ themeMode }),
      weeklyGoal: 3,
      setWeeklyGoal: (n) => set({ weeklyGoal: Math.min(7, Math.max(1, Math.round(n))) }),
      language: null,
      setLanguage: (language) => set({ language }),
      trainingGoal: 'hypertrophy',
      setTrainingGoal: (trainingGoal) => set({ trainingGoal }),
      weightUnit: 'kg',
      unitPendingFor: null,
      warmupPrompt: true,
      stretchPrompt: true,
      setPrompt: (kind, on) => set({ [kind]: on }),
      skipDelete: {},
      muteDelete: (kind) => set((s) => ({ skipDelete: { ...s.skipDelete, [kind]: true } })),
      resetDelete: () => set({ skipDelete: {} }),
      hideInstall: false,
      dismissInstall: () => set({ hideInstall: true }),
    }),
    {
      name: 'djym-prefs',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ themeMode, weeklyGoal, language, trainingGoal, weightUnit, unitPendingFor, warmupPrompt, stretchPrompt, skipDelete, hideInstall }) => ({
        themeMode,
        weeklyGoal,
        language,
        trainingGoal,
        weightUnit,
        unitPendingFor,
        warmupPrompt,
        stretchPrompt,
        skipDelete,
        hideInstall,
      }),
    },
  ),
);
