import { useEffect, useState } from 'react';

import { ageFrom, useUserAccount } from '@/lib/account';
import { fetchLatestWeight } from '@/lib/body';
import { targets, useNutrition, useOwnTargets, type Targets } from '@/lib/nutrition';

/** Objectifs du jour du compte connecté. null sans accord santé, ou s'il manque le poids, la taille ou l'âge. */
export function useTargets(userId: string | undefined): Targets | null {
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const goal = useNutrition((s) => s.goal);
  const own = useOwnTargets();
  const [weightKg, setWeight] = useState<number | null>(null);

  useEffect(() => {
    if (!consented) return;
    let alive = true;
    void fetchLatestWeight().then((w) => alive && setWeight(w));
    return () => {
      alive = false;
    };
  }, [consented]);

  if (!account || !consented) return null;
  return targets({
    sex: account.sex,
    age: ageFrom(account.birthYear),
    heightCm: account.heightCm,
    weightKg,
    daysPerWeek: account.daysPerWeek,
    goal,
    own,
  });
}
