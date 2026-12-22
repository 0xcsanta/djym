import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RegionSheet } from '@/components/coach/coach-prompt';
import { RoutineSheet } from '@/components/routine/routine-sheet';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { WorkoutFlash } from '@/components/today/workout-flash';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { IconButton, Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useAgo } from '@/hooks/use-ago';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useWorkoutFeed } from '@/hooks/use-workout-feed';
import { useAuth } from '@/lib/auth-context';
import { cycleStatus, useUserCycle } from '@/lib/cycle';
import type { GuidedKind } from '@/lib/guided';
import { lastDone, nextRoutine } from '@/lib/next-routine';
import { PROGRAMS } from '@/lib/programs';
import { MAX_ROUTINES, useRoutines, useUserRoutines, type Routine } from '@/lib/routines';
import { useUserWeakPoint, weakStatus } from '@/lib/weak-point';
import { useWorkout } from '@/lib/workout-store';

/** Séances : lancer une routine d'un geste. Tout ce qui sert à préparer est rangé dessous. */
export default function TrainScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const now = useNow(60000);
  const ago = useAgo(now);
  const active = useWorkout((s) => (s.active && s.active.userId === userId ? s.active : null));
  const pending = useWorkout((s) => s.pending);
  const { period, refreshing, refresh } = useWorkoutFeed(userId);
  const routines = useUserRoutines(userId);
  const status = useRoutines((s) => s.status);
  const cycle = cycleStatus(useUserCycle(userId), now);
  const weak = weakStatus(useUserWeakPoint(userId), now);
  const { start, startEmpty, sheet } = useStartRoutine();
  const [opened, setOpened] = useState<Routine | null>(null);
  const [adding, setAdding] = useState(false);
  const [guided, setGuided] = useState<GuidedKind | 'choose' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const full = routines.length >= MAX_ROUTINES;

  const reload = useCallback(() => {
    if (userId) void useRoutines.getState().load(userId);
  }, [userId]);
  useFocusEffect(reload);

  const done = useMemo(() => lastDone(routines, period ?? [], pending, userId), [routines, period, pending, userId]);
  const next = useMemo(() => nextRoutine(routines, done), [routines, done]);
  // la prochaine d'abord, puis celles qui attendent depuis le plus longtemps, puis les jamais faites
  const sorted = useMemo(() => {
    const rank = (r: Routine) => (r.id === next?.id ? 0 : (done.get(r.id) ?? Number.MAX_SAFE_INTEGER));
    return [...routines].sort((a, b) => rank(a) - rank(b));
  }, [routines, done, next]);

  const pick = (go: () => void) => () => {
    setAdding(false);
    go();
  };

  return (
    <>
      <Page
        title={t('train.title')}
        right={<IconButton icon="add" size={30} label={t('train.add')} onPress={() => setAdding(true)} />}
        refreshing={refreshing}
        onRefresh={() => {
          reload();
          void refresh();
        }}>
        <WorkoutFlash />

        {active ? (
          <View style={styles.active}>
            <Text tone="ink2">{t('workout.inProgress')}</Text>
            <Text variant="title" numberOfLines={2}>
              {active.name}
            </Text>
            <Button label={t('today.resume')} onPress={() => router.push('/workout')} />
          </View>
        ) : null}

        {message ? (
          <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
            {message}
          </Text>
        ) : null}

        {sorted.length ? (
          <View>
            {sorted.map((r) => {
              const first = !active && r.id === next?.id;
              const at = done.get(r.id);
              const count = t('routines.exercises', { count: r.exercises.length });
              return (
                <View key={r.id} style={[styles.routine, { borderBottomColor: theme.line }]}>
                  <Pressable
                    onPress={() => setOpened(r)}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.info, pressed && { opacity: 0.6 }]}>
                    <Text variant="title" numberOfLines={2}>
                      {r.name}
                    </Text>
                    <Text variant="label" tone="ink2">
                      {at ? t('train.doneAgo', { count, ago: ago(at).toLowerCase() }) : count}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => start(r)}
                    accessibilityRole="button"
                    accessibilityLabel={t('train.start', { name: r.name })}
                    style={({ pressed }) => [
                      styles.play,
                      { backgroundColor: first ? theme.primary : theme.surface2, opacity: pressed ? 0.8 : 1 },
                    ]}>
                    <Ionicons name="play" size={19} color={first ? theme.onPrimary : theme.ink} style={styles.playIcon} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : status === 'error' ? (
          <View style={styles.empty}>
            <Text tone="ink2">{t('routines.loadError')}</Text>
            <Button variant="secondary" label={t('routines.retry')} onPress={reload} />
          </View>
        ) : status === 'ready' ? (
          <View style={styles.empty}>
            <Text tone="ink2">{t('train.empty')}</Text>
            <Button label={t('today.choose')} onPress={() => router.push('/programs')} />
            <Button variant="ghost" label={t('train.createRoutine')} onPress={() => router.push('/routine/new')} />
          </View>
        ) : (
          <ActivityIndicator color={theme.ink2} style={styles.loader} />
        )}

        <Rows>
          {cycle ? (
            <Row
              label={t('cycle.short')}
              value={cycle.done ? t('cycle.doneShort') : cycle.deload ? t('cycle.deloadShort') : t('cycle.weekOf', { week: cycle.week, weeks: cycle.weeks })}
              onPress={() => router.push('/plan')}
            />
          ) : null}
          {weak ? (
            <Row
              label={t('coach.weak.title')}
              value={weak.done ? t('cycle.doneShort') : t(`coach.zones.${weak.zone}`)}
              onPress={() => router.push('/plan')}
            />
          ) : null}
          <Row label={t('programs.title')} value={String(PROGRAMS.length)} onPress={() => router.push('/programs')} />
          <Row label={t('exercises.title')} onPress={() => router.push('/exercises')} />
          <Row label={t('train.guided')} onPress={() => setGuided('choose')} />
          <Row label={t('coach.tools.techniques')} onPress={() => router.push('/techniques')} />
        </Rows>
      </Page>

      <Sheet visible={adding} onClose={() => setAdding(false)} title={t('train.add')}>
        <SheetAction label={t('train.addEmpty')} hint={t('train.addEmptyHint')} onPress={pick(startEmpty)} />
        <SheetAction label={t('coach.tools.custom')} hint={t('train.addCustomHint')} onPress={pick(() => router.push('/custom-session'))} />
        <SheetAction
          label={t('routines.new')}
          hint={full ? t('routines.limit') : t('train.addRoutineHint')}
          disabled={full}
          onPress={pick(() => router.push('/routine/new'))}
        />
      </Sheet>

      <Sheet visible={guided === 'choose'} onClose={() => setGuided(null)} title={t('train.guided')}>
        <SheetAction label={t('coach.tools.warmup')} onPress={() => setGuided('warmup')} />
        <SheetAction label={t('coach.tools.stretch')} onPress={() => setGuided('stretch')} />
      </Sheet>
      <RegionSheet kind={guided === 'choose' ? null : guided} onClose={() => setGuided(null)} />

      {opened ? <RoutineSheet routine={opened} onClose={() => setOpened(null)} onStart={start} onMessage={setMessage} /> : null}
      {sheet}
    </>
  );
}

const styles = StyleSheet.create({
  active: { gap: Spacing.two },
  routine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderBottomWidth: 1 },
  info: { flex: 1, gap: 1, paddingVertical: 14 },
  play: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  playIcon: { marginLeft: 3 },
  empty: { gap: Spacing.three, paddingVertical: Spacing.two },
  loader: { marginVertical: Spacing.five },
});
