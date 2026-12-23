import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FoodArt } from '@/components/nutrition/food-art';
import { WideTile } from '@/components/progress/insights';
import { GymArt } from '@/components/ui/gym-art';
import { useTargets } from '@/hooks/use-targets';
import { useUserAccount } from '@/lib/account';
import { statsFor, type LoggedWorkout } from '@/lib/feed';
import { kcalStatus, localDay, sum, useDayEntries, useNutrition, type Meal } from '@/lib/nutrition';
import { periodAt, type ReportKind } from '@/lib/report';
import { formatNumber } from '@/lib/workout-math';

/** Repas de cette heure de la journée : le dessin de la tuile change avec lui. */
const mealAt = (hour: number): Meal => (hour < 11 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 18 ? 'snack' : 'dinner');

/** Calories qui restent aujourd'hui (seulement avec l'accord pour les données de santé). */
export function NutritionTile({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const consented = !!useUserAccount(userId)?.healthConsentAt;
  const [day] = useState(() => localDay());
  const entries = useDayEntries(userId, day);
  const target = useTargets(userId);

  useEffect(() => {
    if (consented) void useNutrition.getState().load(userId, day);
  }, [consented, userId, day]);

  if (!consented) return null;
  const { kcal } = sum(entries);
  const status = target ? kcalStatus(kcal, target) : null;
  const n = (v: number) => formatNumber(Math.round(v), i18n.language);
  const value = !target
    ? t('today.eaten', { n: n(kcal) })
    : status === 'in'
      ? t('nutrition.inTarget')
      : status === 'over'
        ? t('today.over', { n: n(kcal - target.high) })
        : t('today.left', { n: n(target.kcal - kcal) });
  return (
    <WideTile
      figure={<FoodArt name={mealAt(new Date().getHours())} size={48} />}
      label={t('nutrition.title')}
      hint={value}
      hintTone={status === 'in' ? 'okText' : 'ink2'}
      onPress={() => router.navigate('/nutrition')}
    />
  );
}

/** Un nouveau bilan vient-il de tomber ? Semaine : lundi et mardi. Mois : du 1er au 3. */
export function freshReport(workouts: LoggedWorkout[]): ReportKind | null {
  const now = new Date();
  const ready = (kind: ReportKind) => {
    const { start, end } = periodAt(kind, now, -1);
    return statsFor(workouts, start, end).workouts > 0 ? kind : null;
  };
  const weekday = (now.getDay() + 6) % 7;
  return (now.getDate() <= 3 && ready('month')) || (weekday <= 1 && ready('week')) || null;
}

/** Nouveau bilan de la semaine ou du mois, sur l'accueil. */
export function ReportTile({ workouts }: { workouts: LoggedWorkout[] }) {
  const { t } = useTranslation();
  const router = useRouter();
  const fresh = freshReport(workouts);
  if (!fresh) return null;
  return (
    <WideTile
      figure={<GymArt name="report" size={46} />}
      label={t(fresh === 'month' ? 'today.reportMonth' : 'today.reportWeek')}
      hint={t('today.reportReady')}
      hintTone="accentText"
      onPress={() => router.push(`/report?kind=${fresh}&offset=-1`)}
    />
  );
}
