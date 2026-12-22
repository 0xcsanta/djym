import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useMorphoMarks } from '@/components/morphology/recommended';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useTheme } from '@/hooks/use-theme';
import { useUserAccount } from '@/lib/account';
import { useExerciseLibrary } from '@/lib/exercises';
import { recovery } from '@/lib/muscle-load';
import { useUserWeakPoint, weakStatus } from '@/lib/weak-point';
import { useWorkout, type ActiveWorkout } from '@/lib/workout-store';
import { picksFor, type Zone } from '@/lib/zones';

/** Pendant la séance : ce que le mode « point faible » a changé, ou une série de 100 si le muscle n'est pas prévu. */
export function WeakPointBanner({ workout, zones }: { workout: ActiveWorkout; zones: Zone[] }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const started = new Date(workout.startedAt).getTime();
  const weak = useUserWeakPoint(workout.userId);
  const status = weakStatus(weak, started);
  const zone = status && !status.done ? status.zone : null;
  const library = useExerciseLibrary((s) => s.exercises);
  const equipment = useUserAccount(workout.userId)?.equipment;
  const marks = useMorphoMarks();
  const loads = useRecentLoads(workout.userId);
  const tired = useMemo(
    () => !!zone && recovery(loads, library).some((r) => r.zone === zone && r.readyAt > started),
    [zone, loads, library, started],
  );
  if (!zone) return null;

  const name = t(`coach.zones.${zone}`);
  const change = workout.weakChange?.zone === zone && workout.weakChange.added ? workout.weakChange : null;
  // série de 100 : muscle absent de la séance et déjà reposé
  const pick =
    !change && workout.exercises.length && !zones.includes(zone) && !tired
      ? picksFor(zone, 'isolation', library, equipment).find((e) => e.tracking !== 'duration' && !(e.slug && marks.caution.has(e.slug)))
      : undefined;
  if (!change && !pick) return null;

  return (
    <View style={[styles.banner, { backgroundColor: theme.surface2 }]}>
      <Ionicons name="trending-up-outline" size={18} color={theme.accentText} />
      <Text variant="caption" tone="ink2" style={styles.flex}>
        {change
          ? change.removed
            ? t('coach.weak.banner', { zone: name, added: change.added, removed: change.removed })
            : t('coach.weak.bannerAdded', { zone: name, added: change.added })
          : t('coach.weak.offer', { zone: name })}
      </Text>
      {pick ? (
        <Pressable
          onPress={() => useWorkout.getState().addHundred(pick, i18n.language.startsWith('fr') ? 'fr' : 'en')}
          accessibilityRole="button"
          style={styles.add}>
          <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.bold }}>
            {t('coach.weak.addHundred')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
  },
  add: { minHeight: TouchTarget, justifyContent: 'center' },
});
