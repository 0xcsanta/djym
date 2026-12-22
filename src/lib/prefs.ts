/** Réglages gardés sur l'appareil. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ThemeName } from '@/constants/theme';
import type { Language } from '@/i18n';
import type { TrainingGoal } from '@/lib/progression';

type Prefs = {
  /** objectif de séances par semaine (anneau de l'accueil) */
  weeklyGoal: number;
  setWeeklyGoal: (n: number) => void;
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
  /** langue choisie dans le profil ; null = langue du téléphone */
  language: Language | null;
  setLanguage: (l: Language) => void;
  /** objectif d'entraînement : règle la fourchette de répétitions des charges suggérées */
  trainingGoal: TrainingGoal;
  setTrainingGoal: (g: TrainingGoal) => void;
  /** proposer l'échauffement au lancement d'une séance, et les étirements à la fin */
  warmupPrompt: boolean;
  stretchPrompt: boolean;
  setPrompt: (kind: 'warmupPrompt' | 'stretchPrompt', on: boolean) => void;
};

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      weeklyGoal: 3,
      setWeeklyGoal: (n) => set({ weeklyGoal: Math.min(7, Math.max(1, Math.round(n))) }),
      theme: 'nuit',
      setTheme: (theme) => set({ theme }),
      language: null,
      setLanguage: (language) => set({ language }),
      trainingGoal: 'hypertrophy',
      setTrainingGoal: (trainingGoal) => set({ trainingGoal }),
      warmupPrompt: true,
      stretchPrompt: true,
      setPrompt: (kind, on) => set({ [kind]: on }),
    }),
    {
      name: 'djym-prefs',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ weeklyGoal, theme, language, trainingGoal, warmupPrompt, stretchPrompt }) => ({
        weeklyGoal,
        theme,
        language,
        trainingGoal,
        warmupPrompt,
        stretchPrompt,
      }),
    },
  ),
);
