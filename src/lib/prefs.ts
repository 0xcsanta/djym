/** Réglages gardés sur l'appareil. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ThemeName } from '@/constants/theme';

type Prefs = {
  /** objectif de séances par semaine (anneau de l'accueil) */
  weeklyGoal: number;
  setWeeklyGoal: (n: number) => void;
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
};

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      weeklyGoal: 3,
      setWeeklyGoal: (n) => set({ weeklyGoal: Math.min(7, Math.max(1, Math.round(n))) }),
      theme: 'nuit',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'djym-prefs',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ weeklyGoal, theme }) => ({ weeklyGoal, theme }),
    },
  ),
);
