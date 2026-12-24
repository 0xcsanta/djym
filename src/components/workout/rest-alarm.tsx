import { useEffect } from 'react';
import { Vibration } from 'react-native';

import { useNow } from '@/hooks/use-now';
import { playRestEnd } from '@/lib/beep';
import { useWorkout } from '@/lib/workout-store';

/** Repos fini depuis plus longtemps (téléphone verrouillé, app fermée) : le signaler n'a plus de sens. */
const LATE_MS = 10_000;

/** Fin du repos : la cloche et la vibration, quel que soit l'écran affiché. */
export function RestAlarm() {
  const rest = useWorkout((s) => s.rest);
  const now = useNow(250, !!rest);

  useEffect(() => {
    if (!rest || now < rest.endsAt) return;
    if (now - rest.endsAt < LATE_MS) {
      Vibration.vibrate(600);
      playRestEnd();
    }
    useWorkout.getState().skipRest();
  }, [rest, now]);

  return null;
}
