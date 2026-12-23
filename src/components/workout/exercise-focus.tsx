import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { GymArt, SET_ART } from '@/components/ui/gym-art';
import { Enter, Pop } from '@/components/ui/motion';
import { IconButton } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { ExerciseMenu, type MenuView } from '@/components/workout/exercise-menu';
import { RestGap, RestSheet } from '@/components/workout/rest-gap';
import { SetCard } from '@/components/workout/set-card';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { useCycle } from '@/lib/cycle';
import { mediaUrls, useLibraryExercise } from '@/lib/exercises';
import { usePrefs } from '@/lib/prefs';
import { deloadTarget, GOAL_RANGES, rangeFromNotes, suggestNext, warmupSets } from '@/lib/progression';
import { mixedRest, restAfter } from '@/lib/rest';
import { formatNumber, noteHeight, parseNumber } from '@/lib/workout-math';
import { previousValues, useBar, useWorkout, type SetType, type Values, type WorkoutExercise, type WorkoutSet } from '@/lib/workout-store';

const SET_TYPES: SetType[] = ['normal', 'warmup', 'drop', 'failure'];

type Props = {
  exercise: WorkoutExercise;
  /** c'est le tour de cet exercice : sa série à faire s'affiche en grand */
  active: boolean;
  /** série touchée ; null : la première pas encore faite */
  selected: string | null;
  onSelect: (setId: string | null) => void;
  position: { first: boolean; last: boolean; inSuperset: boolean; linkedToNext: boolean };
  /** semaine de décharge du cycle */
  deload: boolean;
  /** une série vient d'être validée */
  onValidated: (setId: string) => void;
};

/** Un exercice de la séance : ce qu'on a fait la dernière fois, les séries, et la série à faire en grand. */
export function ExerciseFocus({ exercise, active, selected, onSelect, position, deload, onValidated }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const lang = i18n.language;
  const weight = useWeight();
  const history = useWorkout((s) => s.history[exercise.exerciseId]);
  // séries d'avant la décharge, si elle vient d'avoir lieu : la progression repart de là
  const resume = useCycle((s) => s.resume[exercise.exerciseId]);
  const { addSet, removeSet, setType, setNotes, setRest, applyTarget } = useWorkout.getState();
  const trainingGoal = usePrefs((s) => s.trainingGoal);
  const marks = useMorphoMarks();
  const bar = useBar(exercise.exerciseId);
  const lib = useLibraryExercise(exercise.exerciseId);
  const media = mediaUrls(lib);
  const [optionsFor, setOptionsFor] = useState<string | null>(null);
  /** série dont on règle le repos */
  const [restFor, setRestFor] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);
  const [view, setView] = useState<MenuView>(null);
  const name = lang.startsWith('fr') ? exercise.names.fr : exercise.names.en;
  const { sets, tracking } = exercise;
  const next = sets.find((s) => !s.done);
  const current = active ? (sets.find((s) => s.id === selected) ?? next) : undefined;
  const work = sets.filter((s) => s.type !== 'warmup');
  const options = sets.find((s) => s.id === optionsFor);
  const resting = sets.find((s) => s.id === restFor);

  /** « 80 kg », « 8 reps »… ; les cases vides prennent la valeur de la dernière fois. */
  const parts = (values: Values, previous: Values = {}): string[] => {
    const v = (f: keyof Values) => parseNumber(values[f]) ?? parseNumber(previous[f]);
    const show = (n: number | null, unit: string) => (n === null ? '–' : `${formatNumber(n, lang)} ${unit}`);
    const reps = show(v('reps'), t('workout.fields.reps').toLowerCase());
    const load = v('weight');
    if (tracking === 'weight_reps') return [load === null ? '–' : weight.text(load), reps];
    if (tracking === 'reps') return [reps];
    if (tracking === 'duration') return [show(v('seconds'), 's')];
    return [show(v('km'), 'km'), show(v('minutes'), 'min')];
  };
  const label = (s: WorkoutSet) => (s.type === 'normal' ? String(work.indexOf(s) + 1) : t(`workout.setShort.${s.type}`));
  const title = (s: WorkoutSet) =>
    s.type === 'normal' ? t('workout.setOf', { n: work.indexOf(s) + 1, total: work.length }) : t(`workout.setTypes.${s.type}`);

  const shown = current ?? next;
  const lastTime = shown ? previousValues(history, sets.indexOf(shown), tracking) : {};
  const lastText = Object.keys(lastTime).length
    ? tracking === 'weight_reps' && lastTime.weight
      ? `${weight.text(Number(lastTime.weight))} × ${lastTime.reps ?? '–'}`
      : parts(lastTime).join(', ')
    : null;

  // charge suggérée : fourchette de la note (programmes), sinon reps cibles de la routine, sinon objectif choisi
  const range: [number, number] =
    rangeFromNotes(exercise.notes) ?? (exercise.targetReps ? [exercise.targetReps, exercise.targetReps] : GOAL_RANGES[trainingGoal]);
  const basis = resume ?? history?.lastSets;
  const suggestion =
    tracking === 'weight_reps' && basis
      ? deload
        ? deloadTarget(basis, exercise.equipment, weight.unit)
        : suggestNext(basis, range, exercise.equipment, weight.unit)
      : null;
  const started = work.some((s) => s.done);

  // échauffement : à partir de la charge de travail prévue
  const workWeight = parseNumber(work[0]?.values.weight) ?? suggestion?.weight ?? null;
  const warmups =
    !started && tracking === 'weight_reps' && exercise.equipment !== 'bodyweight' && workWeight
      ? warmupSets(workWeight, exercise.equipment, weight.unit, bar)
      : [];

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Pressable
          onPress={() => setView('info')}
          disabled={!lib}
          accessibilityRole="button"
          accessibilityHint={t('exercise.details')}
          style={({ pressed }) => [styles.headPress, pressed && { opacity: 0.7 }]}>
          {media.length ? <ExerciseAnimation urls={media} label="" animate={active} style={styles.image} /> : null}
          <View style={styles.flex}>
            <Text variant="title" accessibilityRole="header">
              <MorphoMark slug={lib?.slug} marks={marks} size={16} />
              {name}
            </Text>
            {sets.length && !next ? (
              <Text variant="label" tone="okText">
                {t('workout.exerciseDone')}
              </Text>
            ) : lastText ? (
              <Text variant="label" tone="ink2">
                {t('workout.lastTime', { value: lastText })}
              </Text>
            ) : null}
          </View>
        </Pressable>
        <IconButton icon="ellipsis-horizontal" size={22} label={t('workout.exerciseMenu')} onPress={() => setView('menu')} />
      </View>

      {active && suggestion && !started && !applied ? (
        <View style={styles.target}>
          <View style={styles.flex}>
            <Text variant="bodyStrong">
              {t('workout.target', { weight: weight.text(suggestion.weight), reps: suggestion.reps })}
            </Text>
            <Text variant="caption" tone="ink2">
              {suggestion.kind === 'increase'
                ? t('workout.targetIncrease', { delta: weight.text(suggestion.delta) })
                : t(
                    suggestion.kind === 'deload'
                      ? 'workout.targetDeload'
                      : suggestion.kind === 'reps'
                        ? 'workout.targetReps'
                        : 'workout.targetHold',
                  )}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              applyTarget(exercise.id, suggestion.weight, suggestion.reps);
              setApplied(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={t('workout.targetApplyLabel', { weight: weight.text(suggestion.weight), reps: suggestion.reps })}
            style={({ pressed }) => [styles.apply, pressed && { opacity: 0.6 }]}>
            <Text variant="bodyStrong" tone="accentText">
              {t('workout.targetApply')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {exercise.showNotes || exercise.notes ? (
        <TextInput
          value={exercise.notes}
          onChangeText={(v) => setNotes(exercise.id, v)}
          placeholder={t('workout.notePlaceholder')}
          placeholderTextColor={theme.ink2}
          multiline
          maxLength={500}
          accessibilityLabel={t('workout.note')}
          style={[styles.note, { color: theme.ink2, minHeight: noteHeight(exercise.notes) }]}
        />
      ) : null}

      {sets.map((s, i) => {
        // le repos à venir, sauf s'il n'y en a pas : superset, dégressive juste après, série déjà faite
        const gap =
          s.done || position.linkedToNext || sets[i + 1]?.type === 'drop' ? null : (
            <RestGap seconds={restAfter(exercise, s)} after={label(s)} onPress={() => setRestFor(s.id)} />
          );
        if (s.id === current?.id)
          return (
            <Fragment key={s.id}>
              <Enter key={`card-${s.id}`} y={10} scale={0.97}>
                <SwipeToDelete kind="workoutSet" name={title(s)} radius={Radius.lg} onDelete={() => removeSet(exercise.id, s.id)}>
                  <SetCard
                    exercise={exercise}
                    set={s}
                    title={title(s)}
                    previous={previousValues(history, i, tracking)}
                    onOptions={() => setOptionsFor(s.id)}
                    onBar={() => setView('bar')}
                    onClose={() => onSelect(null)}
                    onValidated={() => {
                      onSelect(null);
                      onValidated(s.id);
                    }}
                  />
                </SwipeToDelete>
              </Enter>
              {gap}
            </Fragment>
          );
        const values = parts(s.values, s.done ? {} : previousValues(history, i, tracking));
        const tone = s.done ? 'ink' : 'ink2';
        return (
          <Fragment key={s.id}>
            <SwipeToDelete kind="workoutSet" name={title(s)} onDelete={() => removeSet(exercise.id, s.id)}>
              <Pressable
                onPress={() => onSelect(s.id)}
                accessibilityRole="button"
                accessibilityLabel={`${title(s)}, ${values.join(', ')}${s.done ? `, ${t('workout.setDone')}` : ''}`}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
                <Text
                  tone={s.type === 'warmup' ? 'warmup' : s.type === 'normal' ? tone : 'danger'}
                  style={[styles.number, { fontFamily: Fonts.semibold }]}>
                  {label(s)}
                </Text>
                {values.map((v, k) => (
                  <Text key={k} tone={s.record && k === 0 ? 'record' : tone} style={styles.flex}>
                    {v}
                  </Text>
                ))}
                {s.record ? (
                  <Text variant="label" tone="record" style={{ fontFamily: Fonts.semibold }}>
                    {t('workout.recordShort')}
                  </Text>
                ) : null}
                <Pop on={s.done} from={0.2}>
                  <Ionicons name="checkmark" size={20} color={s.done ? theme.okText : theme.ghost} />
                </Pop>
              </Pressable>
            </SwipeToDelete>
            {gap}
          </Fragment>
        );
      })}

      <Pressable
        onPress={() => addSet(exercise.id)}
        accessibilityRole="button"
        style={({ pressed }) => [styles.add, pressed && { opacity: 0.6 }]}>
        <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.semibold }}>
          {t('workout.addSet')}
        </Text>
      </Pressable>

      <Sheet visible={!!options} onClose={() => setOptionsFor(null)} title={t('workout.setTypeTitle')}>
        {SET_TYPES.map((type) => (
          <SheetAction
            key={type}
            figure={<GymArt name={SET_ART[type]} size={42} />}
            label={t(`workout.setTypes.${type}`)}
            hint={t(`workout.setTypeHints.${type}`)}
            selected={options?.type === type}
            onPress={() => {
              if (options) setType(exercise.id, options.id, type);
              setOptionsFor(null);
            }}
          />
        ))}
        <SheetAction
          label={t('workout.removeSet')}
          icon="trash-outline"
          danger
          onPress={() => {
            if (options) removeSet(exercise.id, options.id);
            setOptionsFor(null);
          }}
        />
      </Sheet>

      <RestSheet
        visible={!!resting}
        onClose={() => setRestFor(null)}
        after={resting ? label(resting) : null}
        current={resting ? restAfter(exercise, resting) : exercise.restSeconds}
        common={mixedRest(exercise) || !sets.length ? null : restAfter(exercise, sets[0])}
        onPick={(sec, all) => {
          if (resting) setRest(exercise.id, sec, all ? undefined : resting.id);
          setRestFor(null);
        }}
      />

      <ExerciseMenu exercise={exercise} name={name} view={view} onView={setView} position={position} warmups={warmups} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { paddingTop: 12, paddingBottom: Spacing.one },
  head: { flexDirection: 'row', alignItems: 'center', marginRight: -10 },
  headPress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: TouchTarget, paddingVertical: Spacing.one },
  image: { width: 68, height: 86 },
  target: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two },
  apply: { minHeight: TouchTarget, justifyContent: 'center', paddingLeft: Spacing.two },
  note: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 20, paddingVertical: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46 },
  number: { width: 26 },
  add: { minHeight: TouchTarget, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: Spacing.three },
});
