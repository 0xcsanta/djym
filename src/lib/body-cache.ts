/**
 * Dernières mensurations lues, gardées sur l'appareil : sans réseau, l'objectif de calories, le poids et la page
 * Corps restent affichés. Rangé par compte, effacé à la déconnexion et si l'accord sur les données de santé est retiré.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Measurement } from '@/lib/body';

/** au-delà, seules les plus récentes sont gardées sur l'appareil */
const MAX = 400;

type State = {
  userId: string | null;
  /** dernier poids (kg) ; `undefined` : jamais lu, `null` : aucun poids noté */
  weight: number | null | undefined;
  items: Measurement[] | null;
  saveWeight: (userId: string, weight: number | null) => void;
  saveItems: (userId: string, items: Measurement[]) => void;
  clear: () => void;
};

const EMPTY = { userId: null, weight: undefined, items: null };

export const useBodyCache = create<State>()(
  persist(
    (set, get) => {
      const mine = (userId: string) => (get().userId === userId ? {} : EMPTY);
      return {
        ...EMPTY,
        saveWeight: (userId, weight) => set({ ...mine(userId), userId, weight }),
        saveItems: (userId, items) => set({ ...mine(userId), userId, items: items.slice(0, MAX) }),
        clear: () => set(EMPTY),
      };
    },
    {
      name: 'djym-body',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, weight, items }) => ({ userId, weight, items }),
    },
  ),
);

/** Dernier poids connu de ce compte : celui de l'appareil tout de suite, puis celui du serveur. */
export const useLatestWeight = (userId: string | undefined) => useBodyCache((s) => (userId && s.userId === userId ? s.weight : undefined));
