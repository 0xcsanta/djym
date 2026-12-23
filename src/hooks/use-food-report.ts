import { useEffect, useState } from 'react';

import { ageFrom, useUserAccount } from '@/lib/account';
import type { Measurement } from '@/lib/body';
import { addDays, type LoggedWorkout } from '@/lib/feed';
import { targets, useNutrition, useOwnTargets, type Targets } from '@/lib/nutrition';
import { previous, type Period } from '@/lib/report';
import { daysOf } from '@/lib/report-details';
import { fetchFood, fetchIntakes, foodReport, type FoodLine, type FoodReport, type Intake } from '@/lib/report-health';
import { localDay } from '@/lib/supplements';

export type FoodData = {
  food: FoodReport;
  /** même chose pour la période d'avant */
  before: FoodReport;
  intakes: Intake[];
  target: Targets | null;
  /** jours de la période déjà commencés */
  days: string[];
  today: string;
};

type Options = {
  /** on ne lit les repas que si on les regarde */
  enabled: boolean;
  userId: string | undefined;
  period: Period;
  /** séances de la période : jours avec ou sans entraînement */
  list: LoggedWorkout[];
  measurements: Measurement[] | null | undefined;
  now: Date;
};
type Loaded = { key: string; food: FoodLine[] | null; intakes: Intake[] | null };

/** Repas et compléments de la période. `data` : undefined pendant la lecture, null si elle a échoué. */
export function useFoodReport({ enabled, userId, period, list, measurements, now }: Options): { data: FoodData | null | undefined; retry: () => void } {
  const account = useUserAccount(userId);
  const goal = useNutrition((s) => s.goal);
  const own = useOwnTargets();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);

  const prev = previous(period, now);
  const from = localDay(period.start);
  const to = localDay(addDays(period.end, -1));
  const prevFrom = localDay(prev.start);
  const key = `${prevFrom} ${to} ${attempt}`;
  useEffect(() => {
    if (!enabled) return;
    let gone = false;
    void Promise.all([fetchFood(prevFrom, to), fetchIntakes(from, to)]).then(([food, intakes]) => {
      if (!gone) setLoaded({ key, food, intakes });
    });
    return () => {
      gone = true;
    };
  }, [enabled, key, prevFrom, from, to]);

  const retry = () => setAttempt((n) => n + 1);
  if (!enabled || loaded?.key !== key) return { data: undefined, retry };
  if (!loaded.food || !loaded.intakes) return { data: null, retry };

  const today = localDay(now);
  const days = daysOf(period, now);
  const target = targets({
    sex: account?.sex ?? null,
    age: ageFrom(account?.birthYear ?? null),
    heightCm: account?.heightCm ?? null,
    weightKg: measurements?.find((m) => m.weight_kg !== null)?.weight_kg ?? null,
    daysPerWeek: account?.daysPerWeek ?? null,
    goal,
    own,
  });
  const trained = new Set(list.map((w) => localDay(new Date(w.started_at))));
  return {
    data: {
      food: foodReport(loaded.food, days, today, trained, target),
      before: foodReport(loaded.food, daysOf({ kind: period.kind, ...prev }, addDays(period.start, -1)), today, trained, target),
      intakes: loaded.intakes,
      target,
      days,
      today,
    },
    retry,
  };
}
