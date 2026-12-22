import { useEffect } from 'react';
import { Platform } from 'react-native';

/** Garde l'écran allumé tant que le composant est affiché (web). Sans effet si le navigateur ne sait pas faire. */
export function useWakeLock() {
  useEffect(() => {
    if (Platform.OS !== 'web' || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let alive = true;
    const request = async () => {
      const got = await navigator.wakeLock.request('screen').catch(() => null);
      if (alive) lock = got;
      else void got?.release();
    };
    // le navigateur relâche le verrou quand l'app passe en arrière-plan : on le redemande au retour
    const onVisible = () => {
      if (document.visibilityState === 'visible') void request();
    };
    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release();
    };
  }, []);
}
