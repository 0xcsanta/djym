import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Row } from '@/components/ui/list';
import { useTargets } from '@/hooks/use-targets';
import { useUserAccount } from '@/lib/account';
import { statsFor, type LoggedWorkout } from '@/lib/feed';
import { kcalStatus, localDay, sum, useDayEntries, useNutrition } from '@/lib/nutrition';
import { periodAt, type ReportKind } from '@/lib/report';
import { useSupplements, useUserSupplements } from '@/lib/supplements';
import { formatNumber } from '@/lib/workout-math';

/** Calories qui restent aujourd'hui (seulement avec l'accord pour les données de santé). */
export function NutritionRow({ userId }: { userId: string }) {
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
  return <Row label={t('nutrition.title')} value={value} valueTone={status === 'in' ? 'okText' : 'ink2'} onPress={() => router.navigate('/nutrition')} />;
}

/** Compléments du jour (affiché seulement si l'utilisateur en suit). */
export function SupplementsRow({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const consented = !!useUserAccount(userId)?.healthConsentAt;
  const { list, today } = useUserSupplements(userId);

  useEffect(() => {
    if (consented) void useSupplements.getState().load(userId);
  }, [consented, userId]);

  if (!consented || !list.length) return null;
  const done = list.filter((s) => today.includes(s.id)).length;
  return (
    <Row
      label={t('supplements.title')}
      value={t('today.taken', { count: done, total: list.length })}
      valueTone={done === list.length ? 'okText' : 'ink2'}
      onPress={() => router.push('/supplements')}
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
export function ReportRow({ workouts }: { workouts: LoggedWorkout[] }) {
  const { t } = useTranslation();
  const router = useRouter();
  const fresh = freshReport(workouts);
  if (!fresh) return null;
  return (
    <Row
      label={t(fresh === 'month' ? 'today.reportMonth' : 'today.reportWeek')}
      value={t('today.reportReady')}
      valueTone="accentText"
      onPress={() => router.push(`/report?kind=${fresh}&offset=-1`)}
    />
  );
}
