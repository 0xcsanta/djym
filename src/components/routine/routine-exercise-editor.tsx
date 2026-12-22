import Ionicons from '@expo/vector-icons/Ionicons';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TechniqueSheet } from '@/components/coach/technique-sheet';
import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { ExerciseInfoSheet } from '@/components/exercise/exercise-info-sheet';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { exerciseName, mediaUrls, useLibraryExercise, type Tracking } from '@/lib/exercises';
import { MAX_ROUTINE_SETS, ROUTINE_FIELDS } from '@/lib/routines';
import { applyTechnique, techniquesFor, type Partner } from '@/lib/techniques';
import { formatRest, noteHeight } from '@/lib/workout-math';
import { REST_OPTIONS, type Field, type SetType, type Values } from '@/lib/workout-store';

export type DraftSet = { key: string; type: SetType; values: Values };
export type DraftExercise = {
  id: string;
  exerciseId: string;
  restSeconds: number;
  notes: string;
  sets: DraftSet[];
  superset?: number | null;
};

export const newDraftSet = (type: SetType = 'normal', values: Values = {}): DraftSet => ({
  key: randomUUID(),
  type,
  values,
});

const SET_TYPES: SetType[] = ['normal', 'warmup', 'drop', 'failure'];
const SET_COL = 40;

type Props = {
  exercise: DraftExercise;
  onChange: (fn: (ex: DraftExercise) => DraftExercise) => void;
  onRemove: () => void;
  onMove: (delta: -1 | 1) => void;
  isFirst: boolean;
  isLast: boolean;
  inSuperset: boolean;
  /** déjà relié à l'exercice suivant */
  linkedToNext: boolean;
  onLinkNext: () => void;
  onUnlink: () => void;
  /** exercices déjà dans la routine */
  usedIds: string[];
  /** ajoute un exercice enchaîné avec celui-ci (pré-fatigue, antagoniste…) */
  onPartner: (partner: Partner, note: string) => void;
};

/** Un exercice dans l'éditeur de routine : repos, note et séries cibles. */
export function RoutineExerciseEditor({
  exercise,
  onChange,
  onRemove,
  onMove,
  isFirst,
  isLast,
  inSuperset,
  linkedToNext,
  onLinkNext,
  onUnlink,
  usedIds,
  onPartner,
}: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const lib = useLibraryExercise(exercise.exerciseId);
  const tracking: Tracking = lib?.tracking ?? 'weight_reps';
  const fields = ROUTINE_FIELDS[tracking];
  const name = lib ? exerciseName(lib, i18n.language) : t('routines.unknownExercise');
  const media = mediaUrls(lib);
  const marks = useMorphoMarks();
  const [typeFor, setTypeFor] = useState<string | null>(null);
  const [restOpen, setRestOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [techOpen, setTechOpen] = useState(false);
  const [showNotes, setShowNotes] = useState(!!exercise.notes);
  const selected = exercise.sets.find((s) => s.key === typeFor);

  const labels = exercise.sets.map((s, i) =>
    s.type !== 'normal'
      ? t(`workout.setShort.${s.type}`)
      : String(exercise.sets.slice(0, i + 1).filter((x) => x.type !== 'warmup').length),
  );

  const updateSet = (key: string, fn: (s: DraftSet) => DraftSet) =>
    onChange((ex) => ({ ...ex, sets: ex.sets.map((s) => (s.key === key ? fn(s) : s)) }));

  const addSet = () =>
    onChange((ex) => {
      if (ex.sets.length >= MAX_ROUTINE_SETS) return ex;
      const last = ex.sets[ex.sets.length - 1];
      return { ...ex, sets: [...ex.sets, newDraftSet('normal', last ? { ...last.values } : {})] };
    });

  return (
    <View style={[styles.card, { borderColor: theme.line }]}>
      <View style={styles.titleRow}>
        <Pressable
          onPress={() => setInfoOpen(true)}
          disabled={!lib}
          accessibilityRole="button"
          accessibilityHint={t('exercise.details')}
          style={styles.titlePress}>
          {media.length ? <ExerciseAnimation urls={media} label="" animate={false} style={styles.thumb} /> : null}
          <Text variant="heading" style={[styles.title, { color: theme.accentText }]} numberOfLines={2}>
            <MorphoMark slug={lib?.slug} marks={marks} size={16} />
            {name}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMenuOpen(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`${t('workout.exerciseMenu')}, ${name}`}
          style={styles.iconBtn}>
          <Ionicons name="ellipsis-vertical" size={20} color={theme.ink2} />
        </Pressable>
      </View>

      <View style={styles.chips}>
        <Pressable onPress={() => setRestOpen(true)} accessibilityRole="button" style={[styles.chip, { backgroundColor: theme.surface2 }]}>
          <Ionicons name="timer-outline" size={16} color={theme.ink} />
          <Text variant="label">
            {exercise.restSeconds ? `${t('workout.rest')} ${formatRest(exercise.restSeconds)}` : t('workout.restOff')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setShowNotes((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showNotes }}
          style={[styles.chip, { backgroundColor: theme.surface2 }]}>
          <Ionicons name="create-outline" size={16} color={theme.ink} />
          <Text variant="label">{t('workout.note')}</Text>
        </Pressable>
      </View>

      {showNotes || exercise.notes ? (
        <TextInput
          value={exercise.notes}
          onChangeText={(v) => onChange((ex) => ({ ...ex, notes: v.slice(0, 500) }))}
          placeholder={t('workout.notePlaceholder')}
          placeholderTextColor={theme.ink2}
          multiline
          maxLength={500}
          accessibilityLabel={t('workout.note')}
          style={[styles.note, { color: theme.ink, backgroundColor: theme.input, minHeight: noteHeight(exercise.notes) }]}
        />
      ) : null}

      <View style={styles.headRow}>
        <Text variant="caption" tone="ink2" style={styles.headSet}>
          {t('workout.set')}
        </Text>
        {fields.map((f) => (
          <Text key={f} variant="caption" tone="ink2" style={styles.headField}>
            {t(`workout.fields.${f}`)}
          </Text>
        ))}
      </View>

      {exercise.sets.map((s, i) => (
        <View key={s.key} style={styles.row}>
          <Pressable
            onPress={() => setTypeFor(s.key)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${t('workout.set')} ${labels[i]}, ${t(`workout.setTypes.${s.type}`)}`}
            style={styles.setCell}>
            <Text
              variant="heading"
              style={[
                styles.center,
                {
                  fontFamily: Fonts.displayBold,
                  color: s.type === 'warmup' ? theme.warmup : s.type === 'normal' ? theme.ink : theme.danger,
                },
              ]}>
              {labels[i]}
            </Text>
          </Pressable>
          {fields.map((f: Field) => (
            <TextInput
              key={f}
              value={s.values[f] ?? ''}
              onChangeText={(v) =>
                updateSet(s.key, (x) => ({ ...x, values: { ...x.values, [f]: v.replace(/[^0-9.,]/g, '').slice(0, 7) } }))
              }
              placeholder="–"
              placeholderTextColor={theme.ink2}
              keyboardType={f === 'reps' || f === 'seconds' ? 'number-pad' : 'decimal-pad'}
              inputMode={f === 'reps' || f === 'seconds' ? 'numeric' : 'decimal'}
              selectTextOnFocus
              maxLength={7}
              accessibilityLabel={`${t('workout.set')} ${labels[i]}, ${t(`workout.fields.${f}`)}`}
              style={[styles.input, { backgroundColor: theme.input, color: theme.ink }]}
            />
          ))}
        </View>
      ))}

      <Pressable
        onPress={addSet}
        disabled={exercise.sets.length >= MAX_ROUTINE_SETS}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.addSet,
          { backgroundColor: theme.surface2, opacity: exercise.sets.length >= MAX_ROUTINE_SETS ? 0.5 : pressed ? 0.8 : 1 },
        ]}>
        <Ionicons name="add" size={20} color={theme.ink} />
        <Text variant="bodyStrong">{t('workout.addSet')}</Text>
      </Pressable>

      <Sheet visible={!!selected} onClose={() => setTypeFor(null)} title={t('workout.setTypeTitle')}>
        {SET_TYPES.map((type) => (
          <SheetAction
            key={type}
            label={t(`workout.setTypes.${type}`)}
            hint={t(`workout.setTypeHints.${type}`)}
            selected={selected?.type === type}
            onPress={() => {
              if (selected) updateSet(selected.key, (x) => ({ ...x, type }));
              setTypeFor(null);
            }}
          />
        ))}
        {exercise.sets.length > 1 ? (
          <SheetAction
            label={t('workout.removeSet')}
            icon="trash-outline"
            danger
            onPress={() => {
              const key = selected?.key;
              setTypeFor(null);
              if (key) onChange((ex) => ({ ...ex, sets: ex.sets.filter((x) => x.key !== key) }));
            }}
          />
        ) : null}
      </Sheet>

      <Sheet visible={restOpen} onClose={() => setRestOpen(false)} title={t('workout.restTitle')}>
        {REST_OPTIONS.map((sec) => (
          <SheetAction
            key={sec}
            label={sec ? formatRest(sec) : t('workout.restOff')}
            selected={exercise.restSeconds === sec}
            onPress={() => {
              onChange((ex) => ({ ...ex, restSeconds: sec }));
              setRestOpen(false);
            }}
          />
        ))}
      </Sheet>

      <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)} title={name}>
        {lib ? (
          <SheetAction
            label={t('exercise.details')}
            icon="information-circle-outline"
            onPress={() => {
              setMenuOpen(false);
              setInfoOpen(true);
            }}
          />
        ) : null}
        {lib && techniquesFor(tracking).length ? (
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
              onMove(-1);
            }}
          />
        ) : null}
        {!isLast ? (
          <SheetAction
            label={t('routines.editor.moveDown')}
            icon="arrow-down"
            onPress={() => {
              setMenuOpen(false);
              onMove(1);
            }}
          />
        ) : null}
        {!isLast && !linkedToNext ? (
          <SheetAction
            label={t('superset.linkNext')}
            icon="link-outline"
            onPress={() => {
              setMenuOpen(false);
              onLinkNext();
            }}
          />
        ) : null}
        {inSuperset ? (
          <SheetAction
            label={t('superset.unlink')}
            icon="unlink-outline"
            onPress={() => {
              setMenuOpen(false);
              onUnlink();
            }}
          />
        ) : null}
        <SheetAction
          label={t('workout.removeExercise')}
          icon="trash-outline"
          danger
          onPress={() => {
            setMenuOpen(false);
            onRemove();
          }}
        />
      </Sheet>

      {lib ? (
        <TechniqueSheet
          visible={techOpen}
          onClose={() => setTechOpen(false)}
          exercise={lib}
          notes={exercise.notes}
          usedIds={usedIds}
          onApply={(id) =>
            onChange((ex) => {
              const res = applyTechnique(
                id,
                { sets: ex.sets, notes: ex.notes, equipment: lib.equipment, tracking },
                i18n.language.startsWith('fr') ? 'fr' : 'en',
                newDraftSet,
              );
              return { ...ex, notes: res.notes, sets: res.sets.slice(0, MAX_ROUTINE_SETS) };
            })
          }
          onPartner={onPartner}
        />
      ) : null}

      <ExerciseInfoSheet exercise={lib} visible={infoOpen} onClose={() => setInfoOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: Spacing.three, borderBottomWidth: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: Spacing.three, paddingRight: Spacing.two },
  titlePress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: TouchTarget },
  thumb: { width: 44, height: 44, borderRadius: Radius.sm },
  title: { flex: 1, fontFamily: Fonts.bold },
  iconBtn: { width: TouchTarget, height: TouchTarget, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34, paddingHorizontal: 10, borderRadius: Radius.sm },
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
  headRow: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.three, paddingBottom: 2 },
  headSet: { width: SET_COL, textAlign: 'center' },
  headField: { flex: 1, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: 5 },
  setCell: { width: SET_COL, minHeight: 40, justifyContent: 'center' },
  center: { textAlign: 'center' },
  input: {
    // sur le web, un champ a une largeur minimale qui ferait sortir la dernière colonne de l'écran
    minWidth: 0,
    flex: 1,
    height: 42,
    borderRadius: Radius.sm + 1,
    textAlign: 'center',
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    paddingVertical: 0,
  },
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
