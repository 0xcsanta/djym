import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { GoalSheet } from '@/components/profile/goal-sheet';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { NutritionRow, ReportRow, SupplementsRow } from '@/components/today/rows';
import { WorkoutFlash } from '@/components/today/workout-flash';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Barbell } from '@/components/workout/barbell';
import { PagePadding, Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useTheme } from '@/hooks/use-theme';
import { useWorkoutFeed } from '@/hooks/use-workout-feed';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { addDays, statsFor, weekStart } from '@/lib/feed';
import { recovery } from '@/lib/muscle-load';
import { lastDone, nextRoutine } from '@/lib/next-routine';
import { usePrefs } from '@/lib/prefs';
import { useProfile } from '@/lib/profile';
import { useRoutines, useUserRoutines, type Routine } from '@/lib/routines';
import { PLATES } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';
import { zoneOf } from '@/lib/zones';

const PREVIEW = 5;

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

  const date = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(now));
  const caption = done >= goal ? t('today.weekDone', { count: done }) : t('today.week', { count: done, goal });
  const plates = PLATES[unit];
  const loaded = Math.min(done, plates.length);
  const total = Math.max(loaded, Math.min(goal, plates.length));

  return (
    <>
      <Page
        title={date.charAt(0).toUpperCase() + date.slice(1)}
        right={
          <Pressable
            onPress={() => router.push('/profile')}
            accessibilityRole="button"
            accessibilityLabel={t('profile.title')}
            hitSlop={8}>
            <Avatar url={avatarUrl} name={name || session?.user.email || ''} size={40} />
          </Pressable>
        }
        refreshing={refreshing}
        onRefresh={refresh}>
        <Pressable
          onPress={() => setGoalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={caption}
          accessibilityHint={t('today.goalHint')}
          style={styles.week}>
          <Barbell plates={plates.slice(0, loaded)} ghosts={plates.slice(loaded, total)} unit={unit} />
          <Text variant="label" tone={done >= goal ? 'okText' : 'ink2'} style={styles.caption}>
            {caption}
          </Text>
        </Pressable>

        <WorkoutFlash />

        {active ? (
          <View style={styles.next}>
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
            <NextRoutine routine={next} userId={userId} now={now} />
            <View>
              <Button label={t('routines.start')} onPress={() => start(next)} />
              <Button variant="ghost" label={t('today.other')} onPress={() => router.navigate('/train')} />
            </View>
          </View>
        ) : routinesStatus === 'loading' || routinesStatus === 'idle' ? (
          <ActivityIndicator color={theme.ink2} style={styles.loader} />
        ) : (
          <View style={styles.next}>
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

        <Rows>
          {period ? <ReportRow workouts={period} /> : null}
          {userId ? <NutritionRow userId={userId} /> : null}
          {userId ? <SupplementsRow userId={userId} /> : null}
        </Rows>
      </Page>
      <GoalSheet visible={goalOpen} onClose={() => setGoalOpen(false)} />
      {sheet}
    </>
  );
}

/** Le nom de la prochaine séance en grand, et ce qu'il y a dedans. */
function NextRoutine({ routine, userId, now }: { routine: Routine; userId: string | undefined; now: number }) {
  const { t, i18n } = useTranslation();
  const library = useExerciseLibrary((s) => s.exercises);
  const marks = useMorphoMarks();
  const loads = useRecentLoads(userId);
  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);

  // muscles de cette séance pas encore reposés : dit ici, au moment où ça sert
  const tired = useMemo(() => {
    const zones = new Set(routine.exercises.map((ex) => byId.get(ex.exerciseId)).map((ex) => (ex ? zoneOf(ex) : null)));
    return recovery(loads, library).filter((r) => r.readyAt > now && zones.has(r.zone));
  }, [routine, byId, loads, library, now]);

  const shown = routine.exercises.slice(0, routine.exercises.length === PREVIEW + 1 ? PREVIEW + 1 : PREVIEW);
  const rest = routine.exercises.length - shown.length;
  return (
    <View>
      <Text tone="ink2">{t('today.next')}</Text>
      <Text variant="hero" numberOfLines={2} accessibilityRole="header">
        {routine.name}
      </Text>
      {tired.length ? (
        <Text variant="label" tone="warmup" style={styles.tired}>
          {t('coach.recovery.tiredList', { zones: tired.map((r) => t(`coach.zones.${r.zone}`).toLowerCase()).join(', ') })}
        </Text>
      ) : null}
      <View style={styles.list}>
        {shown.map((ex) => {
          const lib = byId.get(ex.exerciseId);
          return (
            <View key={ex.id} style={styles.line}>
              <Text style={styles.flex} numberOfLines={1}>
                <MorphoMark slug={lib?.slug} marks={marks} size={13} />
                {lib ? exerciseName(lib, i18n.language) : t('routines.unknownExercise')}
              </Text>
              <Text tone="ink2">{t('today.sets', { count: ex.sets.filter((s) => s.type !== 'warmup').length })}</Text>
            </View>
          );
        })}
        {rest > 0 ? <Text tone="ink2">{t('routines.more', { count: rest })}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  week: { marginHorizontal: -PagePadding, gap: 10 },
  caption: { textAlign: 'center' },
  next: { gap: Spacing.three, marginTop: Spacing.two },
  tired: { marginTop: Spacing.one },
  list: { gap: 7, marginTop: 12 },
  line: { flexDirection: 'row', gap: Spacing.three },
  first: { gap: Spacing.two },
  firstTitle: { fontSize: 36, lineHeight: 41 },
  loader: { marginVertical: Spacing.five },
});
