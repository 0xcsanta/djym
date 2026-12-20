import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { useAuth } from '@/lib/auth-context';
import { useWorkout } from '@/lib/workout-store';

/**
 * Envoie les séances en attente : au démarrage, au retour dans l'app,
 * et sur le web quand le réseau revient.
 */
export function useWorkoutSync() {
  const userId = useAuth().session?.user.id;

  useEffect(() => {
    if (!userId) return;
    const run = () => void useWorkout.getState().sync(userId);
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('online', run);
    }
    return () => {
      sub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('online', run);
    };
  }, [userId]);
}
