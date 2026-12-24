import { useEffect } from 'react';
import { Platform } from 'react-native';

/** Garde l'écran allumé tant que le composant est affiché et que `on` est vrai (web). Sans effet si le navigateur ne sait pas faire. */
export function useWakeLock(on = true) {
  useEffect(() => {
    if (!on || Platform.OS !== 'web' || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let alive = true;
    let asking = false;
    const request = async () => {
      if (asking || (lock && !lock.released) || document.visibilityState !== 'visible') return;
      asking = true;
      const got = await navigator.wakeLock.request('screen').catch(() => null);
      asking = false;
      if (alive) lock = got;
      else void got?.release();
    };
    void request();
    // le navigateur relâche le verrou quand l'app passe en arrière-plan : on le redemande au retour,
    // et au premier appui, car Safari peut refuser une demande faite sans geste
    document.addEventListener('visibilitychange', request);
    document.addEventListener('click', request, true);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', request);
      document.removeEventListener('click', request, true);
      void lock?.release();
    };
  }, [on]);
}
