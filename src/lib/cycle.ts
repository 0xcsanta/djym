/**
 * Cycle d'entraînement de 4, 6 ou 8 semaines. La dernière semaine est une semaine de décharge :
 * charges plus légères et une série de moins pour laisser le corps récupérer, puis on repart.
 *
 * Pendant la décharge, les charges suggérées partent des séances d'avant la décharge, gardées ici
 * (`resume`) : sans ça, la semaine suivante repartirait des charges allégées.
 * Gardé sur l'appareil, par compte.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { HistorySet } from '@/lib/workout-store';

export const CYCLE_LENGTHS = [4, 6, 8] as const;
export type CycleLength = (typeof CYCLE_LENGTHS)[number];

export type Cycle = { userId: string; startedAt: string; weeks: CycleLength };

export type CycleStatus = {
  week: number;
  weeks: CycleLength;
  deload: boolean;
  /** toutes les semaines sont passées */
  done: boolean;
};

const WEEK = 7 * 24 * 3600 * 1000;

/** Début du jour (heure locale) : la semaine change à minuit, pas à l'heure du démarrage. */
function startOfDay(iso: string) {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function cycleStatus(cycle: Cycle | null, now = Date.now()): CycleStatus | null {
  if (!cycle) return null;
  const week = Math.max(1, Math.floor((now - startOfDay(cycle.startedAt)) / WEEK) + 1);
  return { week: Math.min(week, cycle.weeks), weeks: cycle.weeks, deload: week === cycle.weeks, done: week > cycle.weeks };
}

type State = {
  cycle: Cycle | null;
  /** dernières séries de chaque exercice avant la décharge (par id d'exercice) */
  resume: Record<string, HistorySet[]>;
  start: (userId: string, weeks: CycleLength) => void;
  stop: () => void;
  /** Appelé à la fin d'une séance, avec les séries de référence d'avant la séance. */
  noteWorkout: (userId: string, exerciseIds: string[], before: Record<string, HistorySet[]>) => void;
};

export const useCycle = create<State>()(
  persist(
    (set, get) => ({
      cycle: null,
      resume: {},
      start: (userId, weeks) => set({ cycle: { userId, startedAt: new Date().toISOString(), weeks } }),
      stop: () => set({ cycle: null }),
      noteWorkout: (userId, exerciseIds, before) => {
        const { cycle, resume } = get();
        const status = cycle?.userId === userId ? cycleStatus(cycle) : null;
        const next = { ...resume };
        for (const id of exerciseIds) {
          if (status?.deload) {
            // première séance de l'exercice pendant la décharge : on garde les séries d'avant
            if (!next[id] && before[id]?.length) next[id] = before[id];
          } else {
            delete next[id]; // séance normale faite : les nouvelles séries servent de référence
          }
        }
        set({ resume: next });
      },
    }),
    {
      name: 'djym-cycle',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

/** Cycle du compte connecté uniquement. */
export function useUserCycle(userId: string | undefined): Cycle | null {
  return useCycle((s) => (userId && s.cycle?.userId === userId ? s.cycle : null));
}
