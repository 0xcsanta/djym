import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RecoveryCard } from '@/components/coach/recovery-card';
import { ToolsCard } from '@/components/coach/tools-card';
import { WeakPointCard } from '@/components/coach/weak-point-card';
import { CycleCard } from '@/components/train/cycle-card';
import { GlassCard, useGlow } from '@/components/ui/glass';
import { useTabBarSpace } from '@/components/ui/tab-bar-space';
import { RoutineCard } from '@/components/routine/routine-card';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { useUserCycle } from '@/lib/cycle';
import { useExerciseLibrary } from '@/lib/exercises';
import { useRoutines, useUserRoutines } from '@/lib/routines';
import { useUserWeakPoint } from '@/lib/weak-point';
import { useWorkout } from '@/lib/workout-store';

/** Onglet Entraînement > Séance : séance vide, routines à lancer, reprise de la séance en cours. */
export function WorkoutPanel() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const tabSpace = useTabBarSpace();
  const glow = useGlow(24);
  const active = useWorkout((s) => (s.active && s.active.userId === userId ? s.active : null));
  const flash = useWorkout((s) => s.flash);
  const pendingCount = useWorkout((s) => s.pending.filter((p) => p.userId === userId).length);
  const { start, sync, clearFlash } = useWorkout.getState();
  const routines = useUserRoutines(userId);
  const loads = useRecentLoads(userId);
  const { start: startRoutine, sheet: startSheet } = useStartRoutine();
  const weak = useUserWeakPoint(userId);
  const cycle = useUserCycle(userId);
  const weakCard = userId ? <WeakPointCard userId={userId} loads={loads} /> : null;
  const cycleCard = userId ? <CycleCard userId={userId} /> : null;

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
    router.push('/workout');
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabSpace }]}>
        <Text tone="ink2">{t('workout.subtitle')}</Text>

        {active ? (
          <Pressable onPress={() => router.push('/workout')} accessibilityRole="button" style={styles.resumeWrap}>
            <GlassCard style={[styles.resume, { borderColor: theme.primary }]}>
              <View style={[styles.liveDot, glow, { backgroundColor: theme.primary }]} />
              <View style={styles.flex}>
                <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.semibold }}>
                  {t('workout.inProgress')}
                </Text>
                <Text variant="heading" numberOfLines={1}>
                  {active.name}
                </Text>
              </View>
              <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.bold }}>
                {t('routines.resume')}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={theme.accentText} />
            </GlassCard>
          </Pressable>
        ) : null}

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

        <View style={[styles.cta, active ? styles.hidden : null]}>
          <Button
            label={t('workout.startEmpty')}
            icon={<Ionicons name="add" size={22} color={theme.onPrimary} />}
            onPress={begin}
          />
        </View>

        <ToolsCard />
        <RecoveryCard loads={loads} />
        {/* en cours : en haut, pour suivre les semaines ; sinon la proposition passe après les routines */}
        {weak ? weakCard : null}
        {cycle ? cycleCard : null}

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

        {weak && cycle ? null : (
          <View style={styles.invites}>
            {weak ? null : weakCard}
            {cycle ? null : cycleCard}
          </View>
        )}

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
    paddingTop: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.five,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flex: { flex: 1 },
  cta: { marginTop: Spacing.four },
  hidden: { display: 'none' },
  resumeWrap: { marginTop: Spacing.three },
  resume: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1.5 },
  liveDot: { width: 10, height: 10, borderRadius: 5 },
  routines: { gap: Spacing.three, marginTop: Spacing.five },
  invites: { gap: Spacing.two, marginTop: Spacing.four },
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
