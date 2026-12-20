import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ScreenGlow } from '@/components/ui/glass';
import { useTabBarSpace } from '@/components/ui/tab-bar-space';
import { RoutineCard } from '@/components/routine/routine-card';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ActiveWorkout } from '@/components/workout/active-workout';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary } from '@/lib/exercises';
import { useRoutines, useUserRoutines } from '@/lib/routines';
import { useWorkout } from '@/lib/workout-store';

export default function WorkoutScreen() {
  const userId = useAuth().session?.user.id;
  const active = useWorkout((s) => s.active);
  if (active && userId && active.userId === userId) return <ActiveWorkout workout={active} />;
  return <StartWorkout userId={userId} />;
}

function StartWorkout({ userId }: { userId?: string }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const flash = useWorkout((s) => s.flash);
  const pendingCount = useWorkout((s) => s.pending.filter((p) => p.userId === userId).length);
  const { start, sync, clearFlash } = useWorkout.getState();
  const routines = useUserRoutines(userId);
  const { start: startRoutine, sheet: startSheet } = useStartRoutine();

  useFocusEffect(
    useCallback(() => {
      if (userId) void useRoutines.getState().load(userId);
    }, [userId]),
  );

  // la bibliothèque est mise en cache dès maintenant, pour pouvoir ajouter des exercices hors ligne
  useEffect(() => {
    void useExerciseLibrary.getState().load();
  }, []);

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(clearFlash, 6000);
    return () => clearTimeout(id);
  }, [flash, clearFlash]);

  const begin = () => {
    if (!userId) return;
    const day = new Intl.DateTimeFormat(i18n.language, { weekday: 'long' }).format(new Date());
    start(userId, t('workout.defaultName', { day }));
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.four, paddingBottom: tabSpace }]}>
        <Text variant="title" accessibilityRole="header">
          {t('workout.title')}
        </Text>
        <Text tone="ink2">{t('workout.subtitle')}</Text>

        {flash ? (
          <View
            style={[styles.banner, { backgroundColor: flash === 'saved' ? theme.doneRow : theme.surface2 }]}
            accessibilityLiveRegion="polite">
            <Ionicons
              name={flash === 'saved' ? 'checkmark-circle' : 'cloud-offline-outline'}
              size={22}
              color={flash === 'saved' ? theme.okText : theme.ink2}
            />
            <Text variant="label" style={styles.flex}>
              {t(`workout.${flash}`)}
            </Text>
          </View>
        ) : null}

        <View style={styles.cta}>
          <Button
            label={t('workout.startEmpty')}
            icon={<Ionicons name="add" size={22} color={theme.onPrimary} />}
            onPress={begin}
          />
        </View>

        {routines.length ? (
          <View style={styles.routines}>
            <Text variant="heading" accessibilityRole="header">
              {t('workout.yourRoutines')}
            </Text>
            {routines.map((r) => (
              <RoutineCard key={r.id} routine={r} onStart={() => startRoutine(r)} />
            ))}
          </View>
        ) : null}

        {pendingCount > 0 && userId ? (
          <View style={[styles.pending, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <Text variant="label">{t('workout.pending', { count: pendingCount })}</Text>
            <Button variant="secondary" label={t('workout.retrySync')} onPress={() => sync(userId)} />
          </View>
        ) : null}
        {startSheet}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.five,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flex: { flex: 1 },
  cta: { marginTop: Spacing.four },
  routines: { gap: Spacing.three, marginTop: Spacing.five },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: 12,
    borderRadius: Radius.md,
    marginTop: Spacing.three,
  },
  pending: { gap: Spacing.two, padding: Spacing.three, borderRadius: Radius.lg, borderWidth: 1, marginTop: Spacing.four },
});
