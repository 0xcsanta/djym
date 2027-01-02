import { useEffect } from 'react';

import { ageFrom, useUserAccount } from '@/lib/account';
import { fetchLatestWeight } from '@/lib/body';
import { useLatestWeight } from '@/lib/body-cache';
import { targets, useNutrition, useOwnTargets, type Targets } from '@/lib/nutrition';

/** Objectifs du jour du compte connecté. null sans accord santé, ou s'il manque le poids, la taille ou l'âge. */
export function useTargets(userId: string | undefined): Targets | null {
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const goal = useNutrition((s) => s.goal);
  const own = useOwnTargets();
  const weightKg = useLatestWeight(userId) ?? null;

  useEffect(() => {
    if (consented) void fetchLatestWeight(userId);
  }, [consented, userId]);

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
