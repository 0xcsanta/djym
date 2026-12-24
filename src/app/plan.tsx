import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useNow } from '@/hooks/use-now';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { CYCLE_LENGTHS, cycleStatus, useCycle, useUserCycle } from '@/lib/cycle';
import { useExerciseLibrary } from '@/lib/exercises';
import { BALANCE_WEEKS, zoneSets } from '@/lib/muscle-load';
import { useUserWeakPoint, useWeakPoint, WEAK_LENGTHS, WEAK_ZONES, weakStatus, type WeakLength } from '@/lib/weak-point';
import type { Zone } from '@/lib/zones';

const WEEK = 7 * 24 * 3600 * 1000;
/** En dessous, le muscle est surtout peu travaillé : le dire avant de parler de point faible. */
const FEW_SETS = 6;

/** Cycle d'entraînement et point faible : les deux réglages qui changent les séances pendant des semaines. */
export default function PlanScreen() {
  const { t } = useTranslation();
  const back = useBack('/profile');
  const userId = useAuth().session?.user.id;
  const now = useNow(60000);
  const cycleRaw = useUserCycle(userId);
  const cycle = cycleStatus(cycleRaw, now);
  const weakRaw = useUserWeakPoint(userId);
  const weak = weakStatus(weakRaw, now);
  const [sheet, setSheet] = useState<'cycle' | 'weak' | null>(null);

  return (
    <>
      <Page title={t('plan.title')} onBack={back}>
        <View style={styles.block}>
          <Text variant="heading" accessibilityRole="header">
            {t('cycle.title')}
          </Text>
          {cycle ? (
            <>
              <Text variant="title">
                {cycle.done ? t('cycle.done') : cycle.deload ? t('cycle.deloadTitle') : t('cycle.weekOf', { week: cycle.week, weeks: cycle.weeks })}
              </Text>
              <Weeks count={cycle.weeks} current={cycle.done ? cycle.weeks + 1 : cycle.week} deload />
              <Text tone="ink2">{t(cycle.done ? 'cycle.doneHint' : cycle.deload ? 'cycle.deloadHint' : 'cycle.workHint')}</Text>
            </>
          ) : (
            <Text tone="ink2">{t('cycle.hint')}</Text>
          )}
          <Rows card>
            <Row icon="calendar-outline" label={t(!cycle ? 'cycle.start' : cycle.done ? 'cycle.restart' : 'cycle.change')} onPress={() => setSheet('cycle')} />
            {cycle ? <Row icon="stop-circle-outline" label={t('cycle.stop')} trailing={null} onPress={() => useCycle.getState().stop()} /> : null}
          </Rows>
        </View>

        <View style={styles.block}>
          <Text variant="heading" accessibilityRole="header">
            {t('coach.weak.title')}
          </Text>
          {weak ? (
            <>
              <Text variant="title">{weak.done ? t('coach.weak.done') : t(`coach.zones.${weak.zone}`)}</Text>
              {weak.done ? null : (
                <>
                  <Weeks count={weak.weeks} current={weak.week} />
                  <Text variant="label" tone="ink2">
                    {t('coach.weak.weekOf', { week: weak.week, weeks: weak.weeks })}
                  </Text>
                </>
              )}
              <Text tone="ink2">{t(weak.done ? 'coach.weak.doneHint' : 'coach.weak.tip')}</Text>
            </>
          ) : (
            <Text tone="ink2">{t('coach.weak.startHint')}</Text>
          )}
          <Rows card>
            <Row icon="locate-outline" label={t(weak && !weak.done ? 'coach.weak.change' : 'coach.weak.start')} onPress={() => setSheet('weak')} />
            {weak ? (
              <Row icon="stop-circle-outline" label={t(weak.done ? 'coach.weak.close' : 'coach.weak.stop')} trailing={null} onPress={() => useWeakPoint.getState().stop()} />
            ) : null}
          </Rows>
        </View>
      </Page>

      <Sheet visible={sheet === 'cycle'} onClose={() => setSheet(null)} title={t('cycle.title')}>
        {CYCLE_LENGTHS.map((w) => (
          <SheetAction
            key={w}
            label={t('coach.weak.weeks', { count: w })}
            hint={t('cycle.option', { work: w - 1 })}
            selected={cycleRaw?.weeks === w && !cycle?.done}
            onPress={() => {
              if (userId) useCycle.getState().start(userId, w);
              setSheet(null);
            }}
          />
        ))}
      </Sheet>
      {sheet === 'weak' && userId ? (
        <WeakSheet userId={userId} zone={weak && !weak.done ? weak.zone : null} weeks={weak && !weak.done ? weak.weeks : 3} now={now} onClose={() => setSheet(null)} />
      ) : null}
    </>
  );
}

/** Une case par semaine : passées, en cours, à venir. */
function Weeks({ count, current, deload }: { count: number; current: number; deload?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.weeks} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => {
        const reached = i + 1 <= current;
        return (
          <View
            key={i}
            style={[
              styles.week,
              {
                backgroundColor: !reached ? theme.surface2 : deload && i === count - 1 ? theme.warmup : theme.active,
                opacity: i + 1 < current ? 0.5 : 1,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

function WeakSheet({ userId, zone: initial, weeks: initialWeeks, now, onClose }: { userId: string; zone: Zone | null; weeks: WeakLength; now: number; onClose: () => void }) {
  const { t } = useTranslation();
  const loads = useRecentLoads(userId);
  const library = useExerciseLibrary((s) => s.exercises);
  const [zone, setZone] = useState<Zone | null>(initial);
  const [weeks, setWeeks] = useState<WeakLength>(initialWeeks);
  const perWeek = useMemo(() => {
    const recent = loads.filter((w) => w.endedAt >= now - BALANCE_WEEKS * WEEK);
    return recent.length ? zoneSets(recent, library) : null;
  }, [loads, library, now]);
  const sets = zone && perWeek ? Math.round((perWeek.get(zone) ?? 0) / BALANCE_WEEKS) : null;

  return (
    <Sheet visible onClose={onClose} title={t('coach.weak.choose')}>
      <View style={styles.sheet}>
        <View style={styles.chips}>
          {WEAK_ZONES.map((z) => (
            <Choice key={z} label={t(`coach.zones.${z}`)} selected={zone === z} onPress={() => setZone(z)} />
          ))}
        </View>
        {sets !== null ? (
          <Text variant="label" tone="ink2" accessibilityLiveRegion="polite">
            {t('coach.weak.setsNow', { count: sets })} {sets < FEW_SETS ? t('coach.weak.falseWeak') : ''}
          </Text>
        ) : null}
        <Text variant="bodyStrong">{t('coach.weak.howLong')}</Text>
        <View style={styles.chips}>
          {WEAK_LENGTHS.map((w) => (
            <Choice key={w} label={t('coach.weak.weeks', { count: w })} selected={weeks === w} onPress={() => setWeeks(w)} />
          ))}
        </View>
        <Text variant="label" tone="ink2">
          {t('coach.weak.hint')}
        </Text>
        <Button
          label={t('coach.weak.go')}
          disabled={!zone}
          onPress={() => {
            if (zone) useWeakPoint.getState().start(userId, zone, weeks);
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  block: { gap: Spacing.two, marginBottom: Spacing.three },
  weeks: { flexDirection: 'row', gap: 5, marginVertical: Spacing.one },
  week: { flex: 1, height: 10, borderRadius: 3 },
  sheet: { gap: Spacing.three, paddingHorizontal: PagePadding },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
