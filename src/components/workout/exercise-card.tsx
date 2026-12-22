import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TechniqueSheet } from '@/components/coach/technique-sheet';
import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { ExerciseInfoSheet } from '@/components/exercise/exercise-info-sheet';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { COLUMNS, SetRow } from '@/components/workout/set-row';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCycle } from '@/lib/cycle';
import { mediaUrls, useLibraryExercise } from '@/lib/exercises';
import { usePrefs } from '@/lib/prefs';
import { deloadTarget, GOAL_RANGES, rangeFromNotes, suggestNext, warmupSets } from '@/lib/progression';
import { techniquesFor } from '@/lib/techniques';
import { formatNumber, formatRest, noteHeight, parseNumber } from '@/lib/workout-math';
import {
  FIELDS,
  previousValues,
  REST_OPTIONS,
  useWorkout,
  type SetType,
  type WorkoutExercise,
} from '@/lib/workout-store';

const SET_TYPES: SetType[] = ['normal', 'warmup', 'drop', 'failure'];

type Props = {
  exercise: WorkoutExercise;
  isFirst: boolean;
  isLast: boolean;
  inSuperset: boolean;
  /** déjà relié à l'exercice suivant */
  linkedToNext: boolean;
  /** semaine de décharge du cycle */
  deload: boolean;
};

export function ExerciseCard({ exercise, isFirst, isLast, inSuperset, linkedToNext, deload }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const history = useWorkout((s) => s.history[exercise.exerciseId]);
  // séries d'avant la décharge, si elle vient d'avoir lieu : la progression repart de là
  const resume = useCycle((s) => s.resume[exercise.exerciseId]);
  const {
    addSet,
    removeSet,
    setType,
    setRestSeconds,
    setNotes,
    toggleNotes,
    removeExercise,
    moveExercise,
    linkNext,
    unlink,
    applyTarget,
    addWarmup,
    addTechnique,
    addPartner,
  } = useWorkout.getState();
  const trainingGoal = usePrefs((s) => s.trainingGoal);
  const [targetApplied, setTargetApplied] = useState(false);
  const [typeFor, setTypeFor] = useState<string | null>(null);
  const [restOpen, setRestOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [techOpen, setTechOpen] = useState(false);
  const libraryExercise = useLibraryExercise(exercise.exerciseId);
  const media = mediaUrls(libraryExercise);
  const marks = useMorphoMarks();
  const lang = i18n.language;
  const textLang = lang.startsWith('fr') ? 'fr' : 'en';
  const name = lang.startsWith('fr') ? exercise.names.fr : exercise.names.en;
  const fields = FIELDS[exercise.tracking];

  // numérotation : les échauffements ne comptent pas
  const labels = exercise.sets.map((s, i) => {
    if (s.type !== 'normal') return t(`workout.setShort.${s.type}`);
    return String(exercise.sets.slice(0, i + 1).filter((x) => x.type !== 'warmup').length);
  });

  const previousText = (index: number) => {
    const h = history?.lastSets[index];
    if (!h) return '–';
    const f = (v: number | null) => (v === null ? '–' : formatNumber(Number(v), lang));
    switch (exercise.tracking) {
      case 'weight_reps':
        return `${f(h.weight_kg)} × ${f(h.reps)}`;
      case 'reps':
        return `× ${f(h.reps)}`;
      case 'duration':
        return `${f(h.duration_seconds)} s`;
      default:
        return `${h.distance_m === null ? '–' : formatNumber(Number(h.distance_m) / 1000, lang)} km`;
    }
  };

  const selectedSet = exercise.sets.find((s) => s.id === typeFor);

  // charge suggérée : fourchette de la note (programmes), sinon reps cibles de la routine, sinon objectif choisi
  const range: [number, number] =
    rangeFromNotes(exercise.notes) ??
    (exercise.targetReps ? [exercise.targetReps, exercise.targetReps] : GOAL_RANGES[trainingGoal]);
  const basis = resume ?? history?.lastSets;
  const suggestion =
    exercise.tracking === 'weight_reps' && basis
      ? deload
        ? deloadTarget(basis, exercise.equipment)
        : suggestNext(basis, range, exercise.equipment)
      : null;
  const started = exercise.sets.some((s) => s.done && s.type !== 'warmup');
  const showTarget = !!suggestion && !started && !targetApplied;
  const fmtKg = (n: number) => formatNumber(n, lang);

  // échauffement : à partir de la charge de travail prévue
  const firstWork = exercise.sets.find((s) => s.type !== 'warmup');
  const workWeight = parseNumber(firstWork?.values.weight) ?? suggestion?.weight ?? null;
  const warmups =
    exercise.tracking === 'weight_reps' && exercise.equipment !== 'bodyweight' && workWeight
      ? warmupSets(workWeight, exercise.equipment)
      : [];

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Pressable
          onPress={() => setInfoOpen(true)}
          disabled={!libraryExercise}
          accessibilityRole="button"
          accessibilityHint={t('exercise.details')}
          style={styles.titlePress}>
          {media.length ? (
            <ExerciseAnimation urls={media} label="" animate={false} style={styles.thumb} />
          ) : null}
          <Text variant="heading" style={[styles.title, { color: theme.accentText }]} numberOfLines={2}>
            <MorphoMark slug={libraryExercise?.slug} marks={marks} size={16} />
            {name}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMenuOpen(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('workout.exerciseMenu')}
          style={styles.menuButton}>
          <Ionicons name="ellipsis-vertical" size={20} color={theme.ink2} />
        </Pressable>
      </View>

      <View style={styles.chips}>
        <Pressable
          onPress={() => setRestOpen(true)}
          accessibilityRole="button"
          style={[styles.chip, { backgroundColor: theme.surface2 }]}>
          <Ionicons name="timer-outline" size={16} color={theme.ink} />
          <Text variant="label">
            {exercise.restSeconds ? `${t('workout.rest')} ${formatRest(exercise.restSeconds)}` : t('workout.restOff')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => toggleNotes(exercise.id)}
          accessibilityRole="button"
          accessibilityState={{ expanded: exercise.showNotes }}
          style={[styles.chip, { backgroundColor: theme.surface2 }]}>
          <Ionicons name="create-outline" size={16} color={theme.ink} />
          <Text variant="label">{t('workout.note')}</Text>
        </Pressable>
        {warmups.length && !started ? (
          <Pressable
            onPress={() => addWarmup(exercise.id, warmups)}
            accessibilityRole="button"
            accessibilityHint={t('workout.warmupHint', { count: warmups.length })}
            style={[styles.chip, { backgroundColor: theme.surface2 }]}>
            <Ionicons name="flame-outline" size={16} color={theme.warmup} />
            <Text variant="label">{t('workout.warmupAdd')}</Text>
          </Pressable>
        ) : null}
      </View>

      {showTarget && suggestion ? (
        <View style={[styles.target, { backgroundColor: theme.tabActive, borderColor: theme.glassLine }]}>
          <Ionicons
            name={suggestion.kind === 'increase' ? 'trending-up' : suggestion.kind === 'deload' ? 'leaf-outline' : 'bulb-outline'}
            size={20}
            color={theme.accentText}
          />
          <View style={styles.flex}>
            <Text variant="label" style={{ color: theme.accentText, fontFamily: Fonts.bold }}>
              {t('workout.target', { weight: fmtKg(suggestion.weight), reps: suggestion.reps })}
            </Text>
            <Text variant="caption" tone="ink2">
              {suggestion.kind === 'increase'
                ? t('workout.targetIncrease', { delta: fmtKg(suggestion.delta) })
                : suggestion.kind === 'deload'
                  ? t('workout.targetDeload')
                  : suggestion.kind === 'reps'
                  ? t('workout.targetReps')
                    : t('workout.targetHold')}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              applyTarget(exercise.id, suggestion.weight, suggestion.reps);
              setTargetApplied(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={t('workout.targetApplyLabel', { weight: fmtKg(suggestion.weight), reps: suggestion.reps })}
            style={({ pressed }) => [styles.targetBtn, { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 }]}>
            <Text variant="label" style={{ color: theme.onPrimary, fontFamily: Fonts.bold }}>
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
          style={[styles.note, { color: theme.ink, backgroundColor: theme.input, minHeight: noteHeight(exercise.notes) }]}
        />
      ) : null}

      <View style={styles.headRow}>
        <Text variant="caption" tone="ink2" style={[styles.headSet]}>
          {t('workout.set')}
        </Text>
        <Text variant="caption" tone="ink2" style={styles.headPrev}>
          {t('workout.previous')}
        </Text>
        {fields.map((f) => (
          <Text key={f} variant="caption" tone="ink2" style={styles.headField}>
            {t(`workout.fields.${f}`)}
          </Text>
        ))}
        <View style={{ width: COLUMNS.check }} />
      </View>

      {exercise.sets.map((s, i) => (
        <SetRow
          key={s.id}
          exercise={exercise}
          set={s}
          label={labels[i]}
          previous={previousValues(history, i, exercise.tracking)}
          previousText={previousText(i)}
          onPressLabel={() => setTypeFor(s.id)}
        />
      ))}

      <Pressable
        onPress={() => addSet(exercise.id)}
        accessibilityRole="button"
        style={({ pressed }) => [styles.addSet, { backgroundColor: theme.surface2, opacity: pressed ? 0.8 : 1 }]}>
        <Ionicons name="add" size={20} color={theme.ink} />
        <Text variant="bodyStrong">{t('workout.addSet')}</Text>
      </Pressable>

      <Sheet visible={!!selectedSet} onClose={() => setTypeFor(null)} title={t('workout.setTypeTitle')}>
        {SET_TYPES.map((type) => (
          <SheetAction
            key={type}
            label={t(`workout.setTypes.${type}`)}
            hint={t(`workout.setTypeHints.${type}`)}
            selected={selectedSet?.type === type}
            onPress={() => {
              if (selectedSet) setType(exercise.id, selectedSet.id, type);
              setTypeFor(null);
            }}
          />
        ))}
        <SheetAction
          label={t('workout.removeSet')}
          icon="trash-outline"
          danger
          onPress={() => {
            if (selectedSet) removeSet(exercise.id, selectedSet.id);
            setTypeFor(null);
          }}
        />
      </Sheet>

      <Sheet visible={restOpen} onClose={() => setRestOpen(false)} title={t('workout.restTitle')}>
        {REST_OPTIONS.map((sec) => (
          <SheetAction
            key={sec}
            label={sec ? formatRest(sec) : t('workout.restOff')}
            selected={exercise.restSeconds === sec}
            onPress={() => {
              setRestSeconds(exercise.id, sec);
              setRestOpen(false);
            }}
          />
        ))}
      </Sheet>

      <ExerciseInfoSheet exercise={libraryExercise} visible={infoOpen} onClose={() => setInfoOpen(false)} />

      {libraryExercise ? (
        <TechniqueSheet
          visible={techOpen}
          onClose={() => setTechOpen(false)}
          exercise={libraryExercise}
          notes={exercise.notes}
          usedIds={techOpen ? (useWorkout.getState().active?.exercises.map((e) => e.exerciseId) ?? []) : []}
          onApply={(id) => addTechnique(exercise.id, id, textLang)}
          onPartner={(p, note) => addPartner(exercise.id, p.exercise, p.place, note)}
        />
      ) : null}

      <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)} title={name}>
        {libraryExercise ? (
          <SheetAction
            label={t('exercise.details')}
            icon="information-circle-outline"
            onPress={() => {
              setMenuOpen(false);
              setInfoOpen(true);
            }}
          />
        ) : null}
        <SheetAction
          label={t('workout.note')}
          icon="create-outline"
          onPress={() => {
            toggleNotes(exercise.id);
            setMenuOpen(false);
          }}
        />
        {libraryExercise && techniquesFor(exercise.tracking).length ? (
          <SheetAction
            label={t('coach.techniques.add')}
            icon="flash-outline"
            onPress={() => {
              setMenuOpen(false);
              setTechOpen(true);
            }}
          />
        ) : null}
        {!isFirst ? (
          <SheetAction
            label={t('routines.editor.moveUp')}
            icon="arrow-up"
            onPress={() => {
              setMenuOpen(false);
              moveExercise(exercise.id, -1);
            }}
          />
        ) : null}
        {!isLast ? (
          <SheetAction
            label={t('routines.editor.moveDown')}
            icon="arrow-down"
            onPress={() => {
              setMenuOpen(false);
              moveExercise(exercise.id, 1);
            }}
          />
        ) : null}
        {!isLast && !linkedToNext ? (
          <SheetAction
            label={t('superset.linkNext')}
            icon="link-outline"
            onPress={() => {
              setMenuOpen(false);
              linkNext(exercise.id);
            }}
          />
        ) : null}
        {inSuperset ? (
          <SheetAction
            label={t('superset.unlink')}
            icon="unlink-outline"
            onPress={() => {
              setMenuOpen(false);
              unlink(exercise.id);
            }}
          />
        ) : null}
        <SheetAction
          label={t('workout.removeExercise')}
          icon="trash-outline"
          danger
          onPress={() => {
            setMenuOpen(false);
            removeExercise(exercise.id);
          }}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingTop: Spacing.three, paddingBottom: Spacing.two },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: Spacing.three, paddingRight: Spacing.two },
  titlePress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: TouchTarget },
  thumb: { width: 44, height: 44, borderRadius: Radius.sm },
  title: { flex: 1, fontFamily: Fonts.bold },
  menuButton: { width: TouchTarget, height: TouchTarget, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
  },
  flex: { flex: 1 },
  target: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  targetBtn: { minHeight: 38, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  note: {
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 15,
    minHeight: 44,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.three - 4,
    paddingTop: Spacing.three,
    paddingBottom: 2,
  },
  headSet: { width: COLUMNS.set, textAlign: 'center' },
  headPrev: { width: COLUMNS.previous },
  headField: { flex: 1, textAlign: 'center' },
  addSet: {
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    minHeight: TouchTarget,
    borderRadius: Radius.md - 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
