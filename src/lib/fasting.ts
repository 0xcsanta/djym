/**
 * Jeûne intermittent, version prudente : 16 h au maximum, réservé aux adultes, et une vraie période
 * de repas entre deux jeûnes. Pas de record, pas de série de jours, rien qui pousse à aller plus loin.
 * Gardé uniquement sur l'appareil, par compte.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const FAST_HOURS = [12, 14, 16] as const;
export type FastHours = (typeof FAST_HOURS)[number];
/** « J'ai fini de manger il y a… » (heures) */
export const FAST_AGO = [0, 1, 2, 3, 4] as const;

const HOUR = 3600 * 1000;
/** Temps de repas à laisser entre deux jeûnes, pour qu'ils ne s'enchaînent jamais. */
const EATING_HOURS = 8;
/** En dessous, c'est un jeûne interrompu tôt : on peut recommencer tout de suite. */
const SHORT_HOURS = 6;
/** IMC de maigreur (OMS) : pas de jeûne en dessous. */
export const MIN_BMI = 18.5;

export type Fast = { startedAt: number; hours: FastHours };
export type FastStatus = { elapsedMs: number; leftMs: number; endsAt: number; pct: number; done: boolean };

export function fastStatus(fast: Fast, now: number): FastStatus {
  const total = fast.hours * HOUR;
  const elapsed = Math.max(0, now - fast.startedAt);
  return {
    elapsedMs: Math.min(total, elapsed),
    leftMs: Math.max(0, total - elapsed),
    endsAt: fast.startedAt + total,
    pct: Math.min(1, elapsed / total),
    done: elapsed >= total,
  };
}

/** Trop maigre pour jeûner ? Inconnu = non : l'écran demande de toute façon de confirmer. */
export function isUnderweight(weightKg: number | null, heightCm: number | null): boolean {
  return !!weightKg && !!heightCm && weightKg / (heightCm / 100) ** 2 < MIN_BMI;
}

type State = {
  userId: string | null;
  fast: Fast | null;
  /** fin de la période de repas en cours : aucun nouveau jeûne avant */
  eatUntil: number | null;
  start: (userId: string, hours: FastHours, agoHours: number) => void;
  stop: () => void;
};

export const useFasting = create<State>()(
  persist(
    (set, get) => ({
      userId: null,
      fast: null,
      eatUntil: null,
      start: (userId, hours, agoHours) => set({ userId, fast: { hours, startedAt: Date.now() - agoHours * HOUR }, eatUntil: null }),
      stop: () => {
        const { fast } = get();
        if (!fast) return;
        const { elapsedMs, endsAt, done } = fastStatus(fast, Date.now());
        // oublié dans l'app pendant des heures : les repas ont repris à la fin prévue
        const from = done ? endsAt : Date.now();
        set({ fast: null, eatUntil: elapsedMs >= SHORT_HOURS * HOUR ? from + EATING_HOURS * HOUR : null });
      },
    }),
    {
      name: 'djym-fasting',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, fast, eatUntil }) => ({ userId, fast, eatUntil }),
    },
  ),
);
