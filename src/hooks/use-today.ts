import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { localDay } from '@/lib/day';

/**
 * La date du jour (AAAA-MM-JJ), tenue à jour. Une app installée reste en mémoire : rouverte le lendemain matin,
 * elle doit passer au nouveau jour toute seule.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => localDay());
  useEffect(() => {
    const check = () => setToday(localDay());
    check();
    const id = setInterval(check, 30_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);
  return today;
}
