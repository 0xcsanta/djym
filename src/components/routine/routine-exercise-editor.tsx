import Ionicons from '@expo/vector-icons/Ionicons';
import { randomUUID } from 'expo-crypto';
import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TechniqueSheet } from '@/components/coach/technique-sheet';
import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { ExerciseInfoSheet } from '@/components/exercise/exercise-info-sheet';
import { GymArt, SET_ART } from '@/components/ui/gym-art';
import { IconButton } from '@/components/ui/page';
import { NumberInput } from '@/components/ui/number-input';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { RestGap, RestSheet } from '@/components/workout/rest-gap';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { exerciseName, mediaUrls, useLibraryExercise, type Tracking } from '@/lib/exercises';
import { hasRest, mixedRest, restAfter, withRest } from '@/lib/rest';
import { MAX_ROUTINE_SETS, ROUTINE_FIELDS } from '@/lib/routines';
import { applyTechnique, techniquesFor, type Partner } from '@/lib/techniques';
import { formatRest, noteHeight } from '@/lib/workout-math';
import type { Field, SetType, Values } from '@/lib/workout-store';

export type DraftSet = {
  key: string;
  type: SetType;
  values: Values;
  /** repos après cette série ; absent : celui de l'exercice */
  rest?: number | null;
};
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
  /** déplié : on règle ses séries */
  open: boolean;
  onToggle: () => void;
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

/** Un exercice dans l'éditeur de routine : une ligne, qui s'ouvre sur ses séries cibles. */
export function RoutineExerciseEditor({
  exercise,
  open,
  onToggle,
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
  const { unit } = useWeight();
  const lib = useLibraryExercise(exercise.exerciseId);
  const tracking: Tracking = lib?.tracking ?? (exercise.sets.some((s) => s.values.seconds) ? 'duration' : 'weight_reps');
  const fields = ROUTINE_FIELDS[tracking];
  const fieldName = (f: Field) => (f === 'weight' ? unit : t(`workout.fields.${f}`));
  const name = lib ? exerciseName(lib, i18n.language) : t('routines.unknownExercise');
  const media = mediaUrls(lib);
  const marks = useMorphoMarks();
  const [typeFor, setTypeFor] = useState<string | null>(null);
  /** série dont on règle le repos */
  const [restFor, setRestFor] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [techOpen, setTechOpen] = useState(false);
  const [showNotes, setShowNotes] = useState(!!exercise.notes);
  const selected = exercise.sets.find((s) => s.key === typeFor);

  const labels = exercise.sets.map((s, i) =>
    s.type !== 'normal' ? t(`workout.setShort.${s.type}`) : String(exercise.sets.slice(0, i + 1).filter((x) => x.type !== 'warmup').length),
  );

  const updateSet = (key: string, fn: (s: DraftSet) => DraftSet) =>
    onChange((ex) => ({ ...ex, sets: ex.sets.map((s) => (s.key === key ? fn(s) : s)) }));

  const addSet = () =>
    onChange((ex) => {
      if (ex.sets.length >= MAX_ROUTINE_SETS) return ex;
      const last = ex.sets[ex.sets.length - 1];
      return { ...ex, sets: [...ex.sets, { ...newDraftSet('normal', last ? { ...last.values } : {}), rest: last?.rest }] };
    });

  const mixed = mixedRest(exercise);
  const common = exercise.sets.length ? restAfter(exercise, exercise.sets[0]) : exercise.restSeconds;

  // « 3 séries de 8 », ou « 3 séries » si elles diffèrent
  const work = exercise.sets.filter((s) => s.type !== 'warmup');
  const reps = work[0]?.values.reps;
  const summary =
    reps && work.every((s) => s.values.reps === reps)
      ? t('programs.sets', { sets: work.length, reps })
      : t('today.sets', { count: work.length });

  return (
    <SwipeToDelete kind="routineExercise" name={name} onDelete={onRemove}>
      <View style={[styles.item, { borderTopColor: theme.line }]}>
        <View style={styles.head}>
          <Pressable
            onPress={onToggle}
            accessibilityRole="button"
            aria-expanded={open}
            style={({ pressed }) => [styles.headPress, pressed && { opacity: 0.6 }]}>
            {open && media.length ? <ExerciseAnimation urls={media} label="" animate={false} style={styles.thumb} /> : null}
            <Text variant={open ? 'heading' : 'bodyStrong'} style={styles.flex}>
              <MorphoMark slug={lib?.slug} marks={marks} size={16} />
              {name}
            </Text>
            {open ? null : (
              <>
                <Text variant="label" tone="ink2">
                  {summary}
                </Text>
                <Ionicons name="chevron-down" size={18} color={theme.ink2} />
              </>
            )}
          </Pressable>
          {open ? (
            <IconButton
              icon="ellipsis-horizontal"
              size={22}
              label={`${t('workout.exerciseMenu')}, ${name}`}
              onPress={() => setMenuOpen(true)}
            />
          ) : null}
        </View>

        {open ? (
          <>
            <View style={styles.row}>
              <View style={styles.setCell} />
              {fields.map((f) => (
                <Text key={f} variant="caption" tone="ink2" style={styles.headField}>
                  {fieldName(f)}
                </Text>
              ))}
            </View>

            {exercise.sets.map((s, i) => (
              <Fragment key={s.key}>
                <SwipeToDelete
                  kind="routineSet"
                  name={`${t('workout.set')} ${labels[i]}`}
                  disabled={exercise.sets.length < 2}
                  onDelete={() => onChange((ex) => ({ ...ex, sets: ex.sets.filter((x) => x.key !== s.key) }))}>
                  <View style={styles.row}>
                    <Pressable
                      onPress={() => setTypeFor(s.key)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('workout.set')} ${labels[i]}, ${t(`workout.setTypes.${s.type}`)}`}
                      style={[styles.setCell, styles.setPress]}>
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
                      <NumberInput
                        key={f}
                        value={s.values[f]}
                        onChange={(v) => updateSet(s.key, (x) => ({ ...x, values: { ...x.values, [f]: v } }))}
                        unit={f === 'weight' ? unit : undefined}
                        whole={f === 'reps' || f === 'seconds'}
                        placeholder="–"
                        placeholderTextColor={theme.ink2}
                        selectTextOnFocus
                        accessibilityLabel={`${t('workout.set')} ${labels[i]}, ${fieldName(f)}`}
                        style={[styles.input, { backgroundColor: theme.input, color: theme.ink }]}
                      />
                    ))}
                  </View>
                </SwipeToDelete>
                {linkedToNext || !hasRest(exercise.sets, i) ? null : (
                  <RestGap seconds={restAfter(exercise, s)} after={labels[i]} onPress={() => setRestFor(s.key)} />
                )}
              </Fragment>
            ))}

            <View style={styles.links}>
              <Pressable
                onPress={addSet}
                disabled={exercise.sets.length >= MAX_ROUTINE_SETS}
                accessibilityRole="button"
                style={({ pressed }) => [styles.link, { opacity: exercise.sets.length >= MAX_ROUTINE_SETS ? 0.4 : pressed ? 0.6 : 1 }]}>
                <Text variant="label" tone="accentText" style={styles.strong}>
                  {t('workout.addSet')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setRestFor(exercise.sets[0]?.key ?? null)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
                <Text variant="label" tone="ink2">
                  {t(`workout.${mixed ? 'restMixed' : common ? 'restOf' : 'restOff'}`, { time: formatRest(common) })}
                </Text>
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
          </>
        ) : null}

        <Sheet visible={!!selected} onClose={() => setTypeFor(null)} title={t('workout.setTypeTitle')}>
          {SET_TYPES.map((type) => (
            <SheetAction
              key={type}
              figure={<GymArt name={SET_ART[type]} size={42} />}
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

        <RestSheet
          visible={restFor !== null}
          onClose={() => setRestFor(null)}
          rows={exercise.sets
            .map((s, i) => ({
              key: s.key,
              name: s.type === 'normal' ? `${t('workout.set')} ${labels[i]}` : t(`workout.setTypes.${s.type}`),
              seconds: restAfter(exercise, s),
            }))
            .filter((_, i) => hasRest(exercise.sets, i))}
          start={restFor}
          onChange={(key, sec) =>
            onChange((ex) => withRest<DraftSet, DraftExercise>(ex, key === null ? null : ex.sets.findIndex((s) => s.key === key), sec))
          }
        />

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
          {exercise.notes ? null : (
            <SheetAction
              label={t(showNotes ? 'workout.noteHide' : 'workout.noteAdd')}
              icon="create-outline"
              onPress={() => {
                setMenuOpen(false);
                setShowNotes((v) => !v);
              }}
            />
          )}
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
    </SwipeToDelete>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  item: { borderTopWidth: 1 },
  head: { flexDirection: 'row', alignItems: 'center' },
  headPress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingVertical: 6 },
  thumb: { width: 48, height: 60 },
  headField: { flex: 1, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 4 },
  setCell: { width: SET_COL, minHeight: 20, justifyContent: 'center' },
  setPress: { minHeight: TouchTarget },
  center: { textAlign: 'center' },
  strong: { fontFamily: Fonts.semibold },
  input: {
    // sur le web, un champ a une largeur minimale qui ferait sortir la dernière colonne de l'écran
    minWidth: 0,
    flex: 1,
    height: TouchTarget,
    borderRadius: Radius.md,
    textAlign: 'center',
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    paddingVertical: 0,
  },
  links: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { minHeight: TouchTarget, justifyContent: 'center' },
  note: {
    marginBottom: Spacing.three,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 15,
  },
});
