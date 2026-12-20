/**
 * Dernières séances lues pour l'accueil, gardées sur l'appareil : l'accueil s'affiche tout de suite
 * avec les derniers chiffres connus, puis se met à jour en arrière-plan.
 * Rangé par compte : un autre compte sur le même appareil ne voit pas ces séances.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LoggedWorkout } from '@/lib/feed';

type HomeCache = {
  userId: string | null;
  /** séances des 8 dernières semaines (statistiques) */
  period: LoggedWorkout[] | null;
  /** dernières séances (liste en bas de l'accueil) */
  recent: LoggedWorkout[] | null;
  save: (userId: string, period: LoggedWorkout[], recent: LoggedWorkout[]) => void;
};

export const useHomeCache = create<HomeCache>()(
  persist(
    (set) => ({
      userId: null,
      period: null,
      recent: null,
      save: (userId, period, recent) => set({ userId, period, recent }),
    }),
    {
      name: 'djym-home',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, period, recent }) => ({ userId, period, recent }),
    },
  ),
);
