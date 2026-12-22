import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MuscleBars } from '@/components/home/muscle-bars';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useNow } from '@/hooks/use-now';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useWorkoutFeed } from '@/hooks/use-workout-feed';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary } from '@/lib/exercises';
import { muscleSets, weekStart } from '@/lib/feed';
import { BALANCE_WEEKS, imbalance, recovery } from '@/lib/muscle-load';

const HOUR = 3600 * 1000;

/** Muscles : lesquels se reposent encore, et lesquels ont travaillé cette semaine. */
export default function MusclesScreen() {
  const { t } = useTranslation();
  const back = useBack('/progress');
  const userId = useAuth().session?.user.id;
  const now = useNow(60000);
  const { period, refreshing, refresh } = useWorkoutFeed(userId);
  const loads = useRecentLoads(userId);
  const library = useExerciseLibrary((s) => s.exercises);
  const list = useMemo(() => recovery(loads, library), [loads, library]);
  const uneven = useMemo(() => imbalance(loads, library, now), [loads, library, now]);
  const week = useMemo(() => {
    const monday = weekStart(new Date(now)).getTime();
    const byId = new Map(library.map((e) => [e.id, e.primary_muscle]));
    return muscleSets(
      (period ?? []).filter((w) => new Date(w.started_at).getTime() >= monday),
      (id) => byId.get(id),
    );
  }, [period, library, now]);

  const wait = (readyAt: number) => {
    const hours = Math.ceil((readyAt - now) / HOUR);
    return hours < 24 ? t('coach.recovery.hours', { count: hours }) : t('coach.recovery.days', { count: Math.ceil(hours / 24) });
  };
  const tired = list.filter((r) => r.readyAt > now);
  const ready = list.filter((r) => r.readyAt <= now);

  return (
    <Page title={t('progress.muscles')} onBack={back} refreshing={refreshing} onRefresh={refresh}>
      {list.length ? (
        <>
          <Rows title={t('coach.recovery.title')}>
            {tired.map((r) => (
              <Row key={r.zone} label={t(`coach.zones.${r.zone}`)} value={wait(r.readyAt)} valueTone="warmup" />
            ))}
            {ready.length ? <Row label={t('coach.recovery.ready')} hint={ready.map((r) => t(`coach.zones.${r.zone}`)).join(', ')} /> : null}
          </Rows>
          <Text variant="caption" tone="ink2">
            {t('coach.recovery.note')}
          </Text>
        </>
      ) : (
        <Text tone="ink2">{t('coach.recovery.empty')}</Text>
      )}

      {week.length ? (
        <View style={styles.week}>
          <Text variant="heading" accessibilityRole="header">
            {t('progress.setsThisWeek')}
          </Text>
          <MuscleBars muscles={week} />
        </View>
      ) : null}

      {uneven ? (
        <Text tone="ink2">
          {t('coach.balance.hint', {
            weeks: BALANCE_WEEKS,
            strong: t(`coach.zones.${uneven.strong}`),
            weak: t(`coach.zones.${uneven.weak}`),
            strongSets: uneven.strongSets,
            weakSets: uneven.weakSets,
          })}
        </Text>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  week: { gap: Spacing.two, marginTop: Spacing.three },
});
