import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { glassBlur } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { formatMinutes, workoutMinutes, workoutSets, workoutVolume, type LoggedWorkout } from '@/lib/feed';
import { formatNumber } from '@/lib/workout-math';

const PREVIEW = 3;

/** Résumé d'une séance terminée : date, durée, volume, et ses premiers exercices. */
export function WorkoutSummaryCard({ workout, onPress }: { workout: LoggedWorkout; onPress: () => void }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const library = useExerciseLibrary((s) => s.exercises);
  const lang = i18n.language;
  const marks = useMorphoMarks();
  const byId = new Map(library.map((e) => [e.id, e]));
  const date = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(workout.started_at),
  );
  const volume = workoutVolume(workout);
  const rest = workout.workout_exercises.length - PREVIEW;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        glassBlur,
        { backgroundColor: theme.glass, borderColor: theme.glassLine, borderTopColor: theme.glassEdge, opacity: pressed ? 0.85 : 1 },
      ]}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text variant="heading" numberOfLines={1}>
            {workout.name}
          </Text>
          <Text variant="caption" tone="ink2" style={styles.date}>
            {date}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
      </View>

      <View style={styles.metrics}>
        <Metric icon="time-outline" value={formatMinutes(workoutMinutes(workout))} />
        {volume > 0 ? <Metric icon="barbell-outline" value={`${formatNumber(Math.round(volume), lang)} kg`} /> : null}
        <Metric icon="layers-outline" value={`${workoutSets(workout)} ${t('home.stats.sets').toLowerCase()}`} />
      </View>

      <View style={[styles.exercises, { borderTopColor: theme.line }]}>
        {workout.workout_exercises.slice(0, PREVIEW).map((ex) => {
          const lib = byId.get(ex.exercise_id);
          const work = ex.sets.filter((s) => s.set_type !== 'warmup').length;
          return (
            <Text key={ex.id} tone="ink2" numberOfLines={1}>
              <Text style={{ fontFamily: Fonts.semibold }}>{work} × </Text>
              <MorphoMark slug={lib?.slug} marks={marks} size={12} />
              {lib ? exerciseName(lib, lang) : t('routines.unknownExercise')}
            </Text>
          );
        })}
        {rest > 0 ? (
          <Text variant="caption" tone="ink2">
            {t('home.exercisesMore', { count: rest })}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function Metric({ icon, value }: { icon: React.ComponentProps<typeof Ionicons>['name']; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.metric}>
      <Ionicons name={icon} size={16} color={theme.ink2} />
      <Text variant="label">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 22, padding: Spacing.three, gap: Spacing.two },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flex: { flex: 1 },
  date: { textTransform: 'capitalize' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  metric: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  exercises: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two, gap: 2 },
});
