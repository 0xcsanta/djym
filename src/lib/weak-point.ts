/**
 * Mode « point faible » : pendant quelques semaines, l'app ajoute des séries au muscle choisi et en
 * retire autant ailleurs, pour ne pas dépasser ce que le corps peut récupérer. Au bout, tout redevient
 * normal tout seul. Les routines enregistrées ne sont jamais modifiées, seulement la séance lancée.
 * Gardé sur l'appareil, par compte.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LibraryExercise } from '@/lib/exercises';
import { helperZones, zoneOf, type Zone } from '@/lib/zones';

/** Pas plus de quelques semaines : au-delà, le risque de blessure monte. */
export const WEAK_LENGTHS = [2, 3, 4] as const;
export type WeakLength = (typeof WEAK_LENGTHS)[number];
export const WEAK_ZONES: Zone[] = [
  'chest', 'back', 'front_shoulder', 'side_shoulder', 'rear_shoulder', 'biceps', 'triceps', 'forearms', 'traps',
  'abs', 'quadriceps', 'hamstrings', 'glutes', 'calves',
];

export type WeakPoint = { userId: string; zone: Zone; startedAt: string; weeks: WeakLength };
export type WeakStatus = { zone: Zone; week: number; weeks: WeakLength; done: boolean };

const WEEK = 7 * 24 * 3600 * 1000;

export function weakStatus(weak: WeakPoint | null, now = Date.now()): WeakStatus | null {
  if (!weak) return null;
  const start = new Date(weak.startedAt);
  start.setHours(0, 0, 0, 0);
  const week = Math.max(1, Math.floor((now - start.getTime()) / WEEK) + 1);
  return { zone: weak.zone, week: Math.min(week, weak.weeks), weeks: weak.weeks, done: week > weak.weeks };
}

type State = {
  weak: WeakPoint | null;
  start: (userId: string, zone: Zone, weeks: WeakLength) => void;
  stop: () => void;
};

export const useWeakPoint = create<State>()(
  persist(
    (set) => ({
      weak: null,
      start: (userId, zone, weeks) => set({ weak: { userId, zone, weeks, startedAt: new Date().toISOString() } }),
      stop: () => set({ weak: null }),
    }),
    { name: 'djym-weak-point', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** Point faible du compte connecté uniquement. */
export function useUserWeakPoint(userId: string | undefined): WeakPoint | null {
  return useWeakPoint((s) => (userId && s.weak?.userId === userId ? s.weak : null));
}

/** Zone en rattrapage en ce moment, ou null. */
export function activeWeakZone(userId: string): Zone | null {
  const { weak } = useWeakPoint.getState();
  const status = weak?.userId === userId ? weakStatus(weak) : null;
  return status && !status.done ? status.zone : null;
}

const MAX_ADDED = 2;
/** On ne descend jamais sous ce nombre de séries : les points forts gardent l'essentiel de leur travail. */
const KEEP_SETS = 2;

type Item<S> = { exerciseId: string; sets: S[] };
export type WeakChange = { zone: Zone; added: number; removed: number };

/**
 * Ajoute une série aux exercices du point faible (deux au plus) et en retire autant aux exercices
 * qui ont le plus de séries. Les exercices qui aident déjà le point faible ne sont pas touchés.
 */
export function rebalance<S extends { type: string }, T extends Item<S>>(
  items: T[],
  zone: Zone,
  library: LibraryExercise[],
  copy: (last: S) => S,
): { items: T[]; change: WeakChange } {
  const byId = new Map(library.map((e) => [e.id, e]));
  const out = items.map((x) => ({ ...x, sets: [...x.sets] }));
  const work = (x: T) => x.sets.filter((s) => s.type === 'normal' || s.type === 'failure').length;

  let added = 0;
  for (const x of out) {
    const ex = byId.get(x.exerciseId);
    if (!ex || zoneOf(ex) !== zone || added >= MAX_ADDED) continue;
    const at = x.sets.findLastIndex((s) => s.type === 'normal');
    if (at < 0) continue;
    x.sets.splice(at + 1, 0, copy(x.sets[at]));
    added += 1;
  }

  const strong = out.filter((x) => {
    const ex = byId.get(x.exerciseId);
    return !!ex && zoneOf(ex) !== zone && !helperZones(ex).includes(zone);
  });
  let removed = 0;
  while (removed < added) {
    const target = strong.filter((x) => work(x) > KEEP_SETS).sort((a, b) => work(b) - work(a))[0];
    const at = target?.sets.findLastIndex((s) => s.type === 'normal') ?? -1;
    if (!target || at < 0) break;
    target.sets.splice(at, 1);
    removed += 1;
  }
  return { items: out, change: { zone, added, removed } };
}
