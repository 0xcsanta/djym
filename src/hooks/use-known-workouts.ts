import { useMemo } from 'react';

import type { LoggedWorkout } from '@/lib/feed';
import { useHomeCache } from '@/lib/home-cache';

/** Séances gardées sur l'appareil par l'accueil (8 dernières semaines), la plus récente d'abord. */
export function useKnownWorkouts(userId: string | undefined): LoggedWorkout[] | null {
  const period = useHomeCache((s) => (userId && s.userId === userId ? s.period : null));
  const recent = useHomeCache((s) => (userId && s.userId === userId ? s.recent : null));
  return useMemo(() => {
    const all = new Map([...(period ?? []), ...(recent ?? [])].map((w) => [w.id, w]));
    return all.size ? [...all.values()].sort((a, b) => b.started_at.localeCompare(a.started_at)) : null;
  }, [period, recent]);
}
