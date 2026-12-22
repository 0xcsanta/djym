import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { addDays, fetchWorkouts, type LoggedWorkout } from '@/lib/feed';
import { useHomeCache } from '@/lib/home-cache';
import { pendingLoads, toLoads, type Load } from '@/lib/muscle-load';
import { useWorkout } from '@/lib/workout-store';

const DAYS = 14;

/**
 * Séances des 8 dernières semaines, pour la récupération et le point faible. Marche hors ligne : dernières
 * séances gardées pour l'accueil, plus celles pas encore envoyées. Avec du réseau, les deux dernières
 * semaines sont relues.
 */
export function useRecentLoads(userId: string | undefined): Load[] {
  const cached = useHomeCache((s) => (userId && s.userId === userId ? s.period : null));
  const pending = useWorkout((s) => s.pending);
  const [fresh, setFresh] = useState<{ userId: string; since: number; list: LoggedWorkout[] } | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let alive = true;
      const since = addDays(new Date(), -DAYS);
      void fetchWorkouts({ since, limit: 60 }).then((list) => {
        if (alive && list) setFresh({ userId, since: since.getTime(), list });
      });
      return () => {
        alive = false;
      };
    }, [userId]),
  );

  return useMemo(() => {
    if (!userId) return [];
    const recent = fresh?.userId === userId ? fresh : null;
    // les séances récentes relues remplacent celles du cache (une séance supprimée disparaît)
    const old = (cached ?? []).filter((w) => !recent || new Date(w.started_at).getTime() < recent.since);
    const byId = new Map<string, Load>();
    for (const w of [...toLoads(old), ...toLoads(recent?.list ?? []), ...pendingLoads(pending, userId)]) byId.set(w.id, w);
    return [...byId.values()];
  }, [userId, fresh, cached, pending]);
}
