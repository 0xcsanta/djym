import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { IconButton, Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { EditSets } from '@/components/workout/edit-sets';
import { SupersetFrame } from '@/components/workout/superset-frame';
import { PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useDoubtText } from '@/hooks/use-doubt-text';
import { useKnownWorkouts } from '@/hooks/use-known-workouts';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { useAuth } from '@/lib/auth-context';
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
import { askedNow, justAsked } from '@/lib/set-doubt';
import { supersetInfo } from '@/lib/superset';
import { draftOf, problemOf, saveEdit, type DraftExercise, type EditProblem } from '@/lib/workout-edit';
import { formatNumber } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

export default function WorkoutLogScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const weight = useWeight();
  const router = useRouter();
  const library = useExerciseLibrary((s) => s.exercises);
  const [loaded, setWorkout] = useState<LoggedWorkout | null | 'missing'>(null);
  // sans réseau ou en attendant : la copie gardée sur l'appareil
  const userId = useAuth().session?.user.id;
  const known = useKnownWorkouts(userId)?.find((w) => w.id === id) ?? null;
  const workout = loaded ?? known;
  const [draft, setDraft] = useState<DraftExercise[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<{ found: EditProblem; draft: DraftExercise[]; at: number } | null>(null);
  const doubtText = useDoubtText();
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

  const trackingOf = (exerciseId: string): Tracking => library.find((e) => e.id === exerciseId)?.tracking ?? 'weight_reps';
  // il faut la séance du serveur (avec l'identifiant des séries) et tous ses exercices connus
  const editable =
    !!loaded && loaded !== 'missing' && loaded.workout_exercises.every((ex) => library.some((e) => e.id === ex.exercise_id))
      ? draftOf(loaded, trackingOf)
      : null;
  const stopEdit = () => {
    setDraft(null);
    setProblem(null);
    setError(null);
  };
  const save = async () => {
    if (!draft || !editable || !loaded || loaded === 'missing') return;
    setError(null);
    const found = problemOf(editable, draft);
    // chiffre surprenant : un deuxième appui, sans rien changer, le confirme
    const confirmed = typeof found === 'object' && found?.max === null && problem?.draft === draft && !justAsked(problem.at);
    if (found && !confirmed) {
      if (problem?.draft !== draft) setProblem({ found, draft, at: askedNow() });
      return;
    }
    setSaving(true);
    const ok = await saveEdit(editable, draft);
    const fresh = ok ? await fetchWorkout(loaded.id) : null;
    setSaving(false);
    if (!ok) {
      setError(t('log.saveError'));
      return;
    }
    // records et « dernière fois » recalculés avec les nouveaux chiffres
    void useWorkout.getState().loadHistory(loaded.workout_exercises.map((e) => e.exercise_id));
    if (fresh) {
      setWorkout(fresh);
      stopEdit();
    } else leave();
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
        {(failed && !known) || workout ? (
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

  if (draft) {
    const found = problem?.draft === draft ? problem.found : null;
    const doubt = found && typeof found === 'object' ? doubtText(found) : null;
    const message = error ?? (doubt ? doubt.message : found === 'empty' ? t('log.needOne') : found ? t('log.incomplete') : null);
    return (
      <Page
        title={workout.name}
        onBack={stopEdit}
        footer={
          <>
            {message ? (
              <Text variant="label" tone={error || !doubt ? 'danger' : 'ink'} accessibilityLiveRegion="polite">
                {message}
              </Text>
            ) : null}
            <Button label={doubt?.confirm ?? t('log.save')} loading={saving} onPress={save} />
          </>
        }>
        {draft.map((ex) => {
          const lib = byId.get(ex.exerciseId);
          return (
            <EditSets
              key={ex.id}
              name={lib ? exerciseName(lib, lang) : t('routines.unknownExercise')}
              exercise={ex}
              onChange={(next) => setDraft((all) => (all ?? []).map((x) => (x.id === next.id ? next : x)))}
            />
          );
        })}
      </Page>
    );
  }

  return (
    <>
      <Page
        title={workout.name}
        onBack={leave}
        right={
          <View style={styles.actions}>
            <IconButton
              icon="create-outline"
              size={23}
              tone="ink2"
              label={t('log.edit')}
              disabled={!editable || deleting}
              onPress={() => setDraft(editable)}
            />
            <IconButton
              icon="trash-outline"
              size={23}
              tone="ink2"
              label={t('log.delete')}
              disabled={deleting}
              onPress={() => setConfirm(true)}
            />
          </View>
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
  actions: { flexDirection: 'row' },
  loader: { marginTop: Spacing.five },
  exercise: { borderTopWidth: 1, paddingVertical: 10, gap: 2 },
  sheetBody: { paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
});
