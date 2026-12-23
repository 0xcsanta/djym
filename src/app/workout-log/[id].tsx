import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { IconButton, Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { SupersetFrame } from '@/components/workout/superset-frame';
import { PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { exerciseName, useExerciseLibrary, type Tracking } from '@/lib/exercises';
import {
  deleteWorkout,
  fetchWorkout,
  formatMinutes,
  workoutMinutes,
  workoutSets,
  workoutVolume,
  type LoggedSet,
  type LoggedWorkout,
} from '@/lib/feed';
import { supersetInfo } from '@/lib/superset';
import { formatNumber } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

export default function WorkoutLogScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const weight = useWeight();
  const router = useRouter();
  const library = useExerciseLibrary((s) => s.exercises);
  const [workout, setWorkout] = useState<LoggedWorkout | null | 'missing'>(null);
  const [failed, setFailed] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lang = i18n.language;
  const marks = useMorphoMarks();

  useEffect(() => {
    let alive = true;
    void fetchWorkout(id).then((w) => {
      if (!alive) return;
      if (w === null) setFailed(true);
      else setWorkout(w);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  const leave = useBack('/history');

  const remove = async () => {
    if (!workout || workout === 'missing') return;
    setConfirm(false);
    setDeleting(true);
    const ok = await deleteWorkout(workout.id);
    setDeleting(false);
    if (!ok) {
      setError(t('log.deleteError'));
      return;
    }
    // records et « dernière fois » recalculés sans cette séance
    void useWorkout.getState().loadHistory(workout.workout_exercises.map((e) => e.exercise_id));
    leave();
  };

  const byId = new Map(library.map((e) => [e.id, e]));
  const fmt = (v: number, d = 2) => formatNumber(Math.round(v * 10 ** d) / 10 ** d, lang);
  const setText = (s: LoggedSet, tracking: Tracking) => {
    switch (tracking) {
      case 'weight_reps':
        return `${weight.text(s.weight_kg ?? 0)} × ${s.reps ?? 0}`;
      case 'reps':
        return t('report.reps', { count: s.reps ?? 0 });
      case 'duration':
        return `${s.duration_seconds ?? 0} s`;
      default:
        return [
          s.distance_m !== null ? `${fmt(s.distance_m / 1000)} km` : null,
          s.duration_seconds !== null ? `${fmt(s.duration_seconds / 60, 1)} min` : null,
        ]
          .filter(Boolean)
          .join(', ');
    }
  };

  if (workout === null || workout === 'missing')
    return (
      <Page onBack={leave}>
        {failed || workout ? (
          <Text tone="ink2">{t(workout ? 'log.notFound' : 'log.loadError')}</Text>
        ) : (
          <ActivityIndicator color={theme.ink2} style={styles.loader} />
        )}
      </Page>
    );

  const groups = supersetInfo(
    workout.workout_exercises.map((e) => ({ superset: e.superset_group })),
    theme.accentText,
  );
  const date = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(workout.started_at),
  );
  const facts = [
    t('today.sets', { count: workoutSets(workout) }),
    weight.total(workoutVolume(workout)),
    formatMinutes(workoutMinutes(workout)),
  ].join(', ');

  return (
    <>
      <Page
        title={workout.name}
        onBack={leave}
        right={
          <IconButton
            icon="trash-outline"
            size={23}
            tone="ink2"
            label={t('log.delete')}
            disabled={deleting}
            onPress={() => setConfirm(true)}
          />
        }>
        <View>
          <Text tone="ink2">
            {date.charAt(0).toUpperCase() + date.slice(1)}
          </Text>
          <Text>{facts}</Text>
        </View>

        {error ? (
          <Text tone="danger" variant="label" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        <View>
          {workout.workout_exercises.map((ex, i) => {
            const lib = byId.get(ex.exercise_id);
            const tracking: Tracking = lib?.tracking ?? 'weight_reps';
            return (
              <SupersetFrame key={ex.id} info={groups[i]}>
                <Pressable
                  onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.exercise_id } })}
                  disabled={!lib}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.exercise, { borderTopColor: theme.line, opacity: pressed ? 0.6 : 1 }]}>
                  <Text variant="bodyStrong">
                    <MorphoMark slug={lib?.slug} marks={marks} size={16} />
                    {lib ? exerciseName(lib, lang) : t('routines.unknownExercise')}
                  </Text>
                  <Text tone="ink2">
                    {ex.sets
                      .map((s) => (s.set_type === 'normal' ? '' : `${t(`workout.setShort.${s.set_type}`)} `) + setText(s, tracking))
                      .join(', ')}
                  </Text>
                  {ex.notes ? (
                    <Text variant="caption" tone="ink2">
                      {ex.notes}
                    </Text>
                  ) : null}
                </Pressable>
              </SupersetFrame>
            );
          })}
        </View>
      </Page>

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title={t('log.deleteTitle')}>
        <Text tone="ink2" style={styles.sheetBody}>
          {t('log.deleteBody')}
        </Text>
        <SheetAction label={t('log.delete')} icon="trash-outline" danger onPress={remove} />
        <SheetAction label={t('workout.cancel')} onPress={() => setConfirm(false)} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: Spacing.five },
  exercise: { borderTopWidth: 1, paddingVertical: 10, gap: 2 },
  sheetBody: { paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
});
