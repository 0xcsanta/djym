import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ensureExercises, useExerciseLibrary } from '@/lib/exercises';
import { addDays, fetchWorkouts, weekStart, type LoggedWorkout } from '@/lib/feed';
import { useHomeCache } from '@/lib/home-cache';

export const FEED_WEEKS = 8;
const RECENT = 10;

/**
 * Séances des 8 dernières semaines et les plus récentes. Affiche tout de suite les dernières connues
 * (gardées sur l'appareil), puis relit Supabase à chaque retour sur l'écran.
 */
export function useWorkoutFeed(userId: string | undefined) {
  const period = useHomeCache((s) => (userId && s.userId === userId ? s.period : null));
  const recent = useHomeCache((s) => (userId && s.userId === userId ? s.recent : null));
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    const since = addDays(weekStart(new Date()), -7 * (FEED_WEEKS - 1));
    const [p, r]: (LoggedWorkout[] | null)[] = await Promise.all([fetchWorkouts({ since, limit: 300 }), fetchWorkouts({ limit: RECENT })]);
    setFailed(!p || !r);
    if (!p || !r) return;
    useHomeCache.getState().save(userId, p, r);
    void ensureExercises([...p, ...r].flatMap((w) => w.workout_exercises.map((ex) => ex.exercise_id)));
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void useExerciseLibrary.getState().load();
      void load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return { period, recent, failed, reload: load, refreshing, refresh };
}
