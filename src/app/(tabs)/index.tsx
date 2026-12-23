import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GoalSheet } from '@/components/profile/goal-sheet';
import { WideTiles } from '@/components/progress/insights';
import { RoutineFigure } from '@/components/routine/routine-figure';
import { RoutineSheet } from '@/components/routine/routine-sheet';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { NutritionTile, ReportTile } from '@/components/today/rows';
import { WorkoutFlash } from '@/components/today/workout-flash';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { PressScale } from '@/components/ui/motion';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Barbell } from '@/components/workout/barbell';
import { PagePadding, Radius, Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useTheme } from '@/hooks/use-theme';
import { useWorkoutFeed } from '@/hooks/use-workout-feed';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary } from '@/lib/exercises';
import { addDays, statsFor, weekStart } from '@/lib/feed';
import { recovery } from '@/lib/muscle-load';
import { lastDone, nextRoutine } from '@/lib/next-routine';
import { usePrefs } from '@/lib/prefs';
import { useProfile } from '@/lib/profile';
import { useRoutines, useUserRoutines, type Routine } from '@/lib/routines';
import { PLATES } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';
import { zonesOfExercises } from '@/lib/zones';

/** Aujourd'hui : une seule question, « que faire maintenant ? ». La semaine se lit sur la barre. */
export default function TodayScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const theme = useTheme();
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user.id;
  const now = useNow(60000);

  const { period, failed, reload, refreshing, refresh } = useWorkoutFeed(userId);
  const pending = useWorkout((s) => s.pending);
  const active = useWorkout((s) => (s.active && s.active.userId === userId ? s.active : null));
  const routines = useUserRoutines(userId);
  const routinesStatus = useRoutines((s) => s.status);
  const goal = usePrefs((s) => s.weeklyGoal);
  const unit = usePrefs((s) => s.weightUnit);
  const name = useProfile((s) => (s.userId === userId ? s.displayName : ''));
  const avatarUrl = useProfile((s) => (s.userId === userId ? s.avatarUrl : null));
  const { start, startEmpty, sheet } = useStartRoutine();
  const [goalOpen, setGoalOpen] = useState(false);
  const [opened, setOpened] = useState<Routine | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    void useProfile.getState().load(userId);
    void useRoutines.getState().load(userId);
  }, [userId]);

  // les séances pas encore envoyées comptent déjà sur la barre
  const done = useMemo(() => {
    const monday = weekStart(new Date(now));
    const sent = statsFor(period ?? [], monday, addDays(monday, 7)).workouts;
    const known = new Set((period ?? []).map((w) => w.id));
    const waiting = pending.filter(
      (p) => p.userId === userId && !known.has(String(p.payload.id)) && new Date(String(p.payload.started_at)) >= monday,
    );
    return sent + waiting.length;
  }, [period, pending, userId, now]);

  const next = useMemo(
    () => nextRoutine(routines, lastDone(routines, period ?? [], pending, userId)),
    [routines, period, pending, userId],
  );

  const today = new Date(now);
  const date = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(today);
  const first = name?.trim().split(/\s+/)[0];
  const hello = t(today.getHours() >= 18 || today.getHours() < 4 ? 'today.evening' : 'today.hello');
  const caption = done >= goal ? t('today.weekDone', { count: done }) : t('today.week', { count: done, goal });
  const plates = PLATES[unit];
  const loaded = Math.min(done, plates.length);
  const total = Math.max(loaded, Math.min(goal, plates.length));

  return (
    <>
      <Page refreshing={refreshing} onRefresh={refresh}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <Text variant="display" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
              {first ? `${hello} ${first}` : hello}
            </Text>
            <Text tone="ink2">{date.charAt(0).toUpperCase() + date.slice(1)}</Text>
          </View>
          <PressScale onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel={t('profile.title')} hitSlop={8}>
            <Avatar url={avatarUrl} name={name || session?.user.email || ''} size={48} />
          </PressScale>
        </View>

        <PressScale
          onPress={() => setGoalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={caption}
          accessibilityHint={t('today.goalHint')}
          style={styles.week}>
          <Barbell plates={plates.slice(0, loaded)} ghosts={plates.slice(loaded, total)} unit={unit} />
          <Text tone={done >= goal ? 'okText' : 'ink2'} style={styles.caption}>
            {caption}
          </Text>
        </PressScale>

        <WorkoutFlash />

        {active ? (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View>
              <Text tone="ink2">{t('workout.inProgress')}</Text>
              <Text variant="hero" numberOfLines={2} accessibilityRole="header">
                {active.name}
              </Text>
            </View>
            <Button label={t('today.resume')} onPress={() => router.push('/workout')} />
          </View>
        ) : next ? (
          <View style={styles.next}>
            <View style={[styles.card, { backgroundColor: theme.surface }]}>
              <PressScale onPress={() => setOpened(next)} accessibilityRole="button" to={0.98}>
                <NextRoutine routine={next} userId={userId} now={now} />
              </PressScale>
              <Button label={t('routines.start')} onPress={() => start(next)} />
            </View>
            {message ? (
              <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
                {message}
              </Text>
            ) : null}
            <Button variant="ghost" label={t('today.other')} onPress={() => router.navigate('/train')} />
          </View>
        ) : routinesStatus === 'loading' || routinesStatus === 'idle' ? (
          <ActivityIndicator color={theme.ink2} style={styles.loader} />
        ) : (
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.first}>
              <Text variant="hero" accessibilityRole="header" style={styles.firstTitle}>
                {t('today.firstTitle')}
              </Text>
              <Text tone="ink2">{t('today.firstBody')}</Text>
            </View>
            <View>
              <Button label={t('today.choose')} onPress={() => router.push('/programs')} />
              <Button variant="ghost" label={t('workout.startEmpty')} onPress={startEmpty} />
            </View>
          </View>
        )}

        {failed && !period ? (
          <Button variant="ghost" label={`${t('home.loadError')} ${t('home.retry')}`} onPress={reload} />
        ) : null}

        <WideTiles>
          {userId ? <NutritionTile userId={userId} /> : null}
          {period ? <ReportTile workouts={period} /> : null}
        </WideTiles>
      </Page>
      <GoalSheet visible={goalOpen} onClose={() => setGoalOpen(false)} />
      {opened ? <RoutineSheet routine={opened} onClose={() => setOpened(null)} onStart={start} onMessage={setMessage} /> : null}
      {sheet}
    </>
  );
}

/** secondes d'une série, en plus du repos */
const SET_SECONDS = 40;

/** La prochaine séance : son nom en grand, les muscles allumés, et combien de temps prévoir. */
function NextRoutine({ routine, userId, now }: { routine: Routine; userId: string | undefined; now: number }) {
  const { t } = useTranslation();
  const library = useExerciseLibrary((s) => s.exercises);
  const loads = useRecentLoads(userId);
  const zones = useMemo(
    () =>
      zonesOfExercises(
        routine.exercises.map((ex) => ex.exerciseId),
        library,
      ),
    [routine, library],
  );
  // muscles de cette séance pas encore reposés : dit ici, au moment où ça sert
  const tired = useMemo(
    () => recovery(loads, library).filter((r) => r.readyAt > now && zones.includes(r.zone)),
    [zones, loads, library, now],
  );
  const seconds = routine.exercises.reduce((a, ex) => a + ex.sets.length * (ex.restSeconds + SET_SECONDS), 0);
  const minutes = Math.max(5, Math.round(seconds / 300) * 5);

  return (
    <View>
      <Text tone="ink2">{t('today.next')}</Text>
      <Text variant="hero" numberOfLines={2} accessibilityRole="header">
        {routine.name}
      </Text>
      <View style={styles.about}>
        <View style={styles.figure}>
          <RoutineFigure zones={zones} height={148} />
        </View>
        <View style={styles.facts}>
          <Text>{t('routines.exercises', { count: routine.exercises.length })}</Text>
          <Text>{t('today.about', { n: minutes })}</Text>
          {tired.length ? (
            <Text variant="label" tone="warmup" style={styles.tired}>
              {t('coach.recovery.tiredList', { zones: tired.map((r) => t(`coach.zones.${r.zone}`).toLowerCase()).join(', ') })}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  week: { marginHorizontal: -PagePadding, marginTop: Spacing.four, marginBottom: Spacing.three, gap: Spacing.three },
  caption: { textAlign: 'center' },
  next: { gap: Spacing.two },
  card: { borderRadius: Radius.lg, padding: 20, gap: 20 },
  about: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: Spacing.three },
  figure: { flexDirection: 'row', gap: 4 },
  facts: { flex: 1, gap: Spacing.one },
  tired: { marginTop: Spacing.one },
  first: { gap: Spacing.two },
  firstTitle: { fontSize: 34, lineHeight: 39 },
  loader: { marginVertical: Spacing.five },
});
