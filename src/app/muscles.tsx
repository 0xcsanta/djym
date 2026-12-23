import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BodyModel } from '@/components/body3d/body-model';
import { MuscleBars } from '@/components/home/muscle-bars';
import { Battery, ChargeList } from '@/components/progress/charge-list';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useNow } from '@/hooks/use-now';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useWorkoutFeed } from '@/hooks/use-workout-feed';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary } from '@/lib/exercises';
import { muscleSets, weekStart } from '@/lib/feed';
import { BALANCE_WEEKS, charge, imbalance, recovery } from '@/lib/muscle-load';
import { ZONES, type Zone } from '@/lib/zones';

const HOUR = 3600 * 1000;

/** Muscles : lesquels se rechargent encore, et lesquels ont travaillé cette semaine. */
export default function MusclesScreen() {
  const { t } = useTranslation();
  const back = useBack('/progress');
  const userId = useAuth().session?.user.id;
  const female = useUserAccount(userId)?.sex === 'female';
  const now = useNow(60000);
  const { height } = useWindowDimensions();
  const [selected, setSelected] = useState<Zone | null>(null);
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
  const names = (rs: typeof list) => rs.map((r) => t(`coach.zones.${r.zone}`)).join(', ');
  // un muscle qui n'a pas travaillé ces derniers jours est chargé
  const levels = Object.fromEntries(ZONES.map((z) => [z, 1])) as Record<Zone, number>;
  for (const r of tired) levels[r.zone] = Math.min(0.96, charge(r, now));
  const picked = tired.find((r) => r.zone === selected);

  return (
    <Page title={t('progress.muscles')} onBack={back} refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.bleed}>
        <BodyModel
          mode="charge"
          heat={levels}
          female={female}
          selected={selected}
          onSelect={(z) => setSelected((old) => (old === z ? null : z))}
          height={Math.round(Math.min(420, Math.max(300, height * 0.46)))}
          label={tired.length ? t('coach.recovery.tiredList', { zones: names(tired) }) : t('coach.recovery.all')}
        />
      </View>
      <View style={styles.caption} accessibilityLiveRegion="polite">
        <Text variant="title" style={styles.center}>
          {selected
            ? t(`coach.zones.${selected}`)
            : tired.length
              ? t('coach.recovery.charging', { count: tired.length })
              : t('coach.recovery.all')}
        </Text>
        <Text tone="ink2" style={styles.center}>
          {picked
            ? `${Math.floor(charge(picked, now) * 100)} %, ${wait(picked.readyAt)}`
            : selected
              ? t('coach.recovery.full')
              : t(list.length ? 'progress.body.hint' : 'coach.recovery.empty')}
        </Text>
      </View>

      {tired.length ? <ChargeList items={tired} now={now} wait={wait} /> : null}
      {ready.length ? (
        <View style={styles.ready} accessible accessibilityLabel={`${t('coach.recovery.ready')} : ${names(ready)}`}>
          <View style={styles.full}>
            <Battery level={1} />
          </View>
          <View style={styles.flex}>
            <Text variant="bodyStrong">{t('coach.recovery.ready')}</Text>
            <Text variant="label" tone="ink2">
              {names(ready)}
            </Text>
          </View>
        </View>
      ) : null}
      {list.length ? (
        <Text variant="caption" tone="ink2">
          {t('coach.recovery.note')}
        </Text>
      ) : null}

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
  flex: { flex: 1 },
  // le mannequin tourne sur toute la largeur de l'écran
  bleed: { marginHorizontal: -PagePadding, paddingHorizontal: PagePadding },
  caption: { minHeight: 52, justifyContent: 'center' },
  center: { textAlign: 'center' },
  ready: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  full: { width: 52, flexDirection: 'row' },
  week: { gap: Spacing.two, marginTop: Spacing.three },
});
