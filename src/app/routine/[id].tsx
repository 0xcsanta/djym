import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { newDraftSet, RoutineExerciseEditor, type DraftExercise } from '@/components/routine/routine-exercise-editor';
import { Button } from '@/components/ui/button';
import { Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { ExercisePicker } from '@/components/workout/exercise-picker';
import { SupersetFrame } from '@/components/workout/superset-frame';
import { Fonts, PagePadding, Radius, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { ensureExercises, useExerciseLibrary, type LibraryExercise } from '@/lib/exercises';
import { guessTracking, MAX_ROUTINE_EXERCISES, MAX_ROUTINES, routineSetValues, useRoutines, valuesToRoutineSet, type Routine } from '@/lib/routines';
import { linkWithNext, normalizeSupersets, supersetInfo, unlinkSuperset } from '@/lib/superset';
import type { Partner } from '@/lib/techniques';
import { noteHeight } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

type Draft = { id: string; name: string; notes: string; exercises: DraftExercise[] };

function toDraft(r: Routine, tracking: (exerciseId: string) => LibraryExercise['tracking']): Draft {
  return {
    id: r.id,
    name: r.name,
    notes: r.notes,
    exercises: r.exercises.map((ex) => ({
      id: ex.id,
      exerciseId: ex.exerciseId,
      restSeconds: ex.restSeconds,
      notes: ex.notes,
      superset: ex.superset ?? null,
      sets: ex.sets.map((s) => ({ ...newDraftSet(s.type, clean(routineSetValues(s, tracking(ex.exerciseId)))), rest: s.rest })),
    })),
  };
}

function clean<T extends Record<string, string | undefined>>(v: T): T {
  return Object.fromEntries(Object.entries(v).filter(([, x]) => x)) as T;
}

/** Contenu comparable (sans les clés internes des séries), pour savoir s'il y a des changements. */
const snapshot = (d: Draft) =>
  JSON.stringify({ ...d, exercises: d.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => [s.type, s.values, s.rest ?? null]) })) });

export default function RoutineEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const routine = useRoutines((s) => (isNew ? undefined : s.routines.find((r) => r.id === id)));
  const known = useExerciseLibrary((s) => !!routine?.exercises.every((ex) => s.exercises.some((e) => e.id === ex.exerciseId)));
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    void useExerciseLibrary.getState().load();
  }, []);

  // un exercice perso créé sur un autre appareil manque peut-être à la bibliothèque gardée ici
  useEffect(() => {
    if (!routine || known) return;
    let alive = true;
    void ensureExercises(routine.exercises.map((ex) => ex.exerciseId)).then(() => alive && setChecked(true));
    return () => {
      alive = false;
    };
  }, [routine, known]);

  if (!isNew && !routine) return <NotFound />;
  // la bibliothèque donne le type de suivi de chaque exercice : on l'attend pour une routine existante
  if (!isNew && !known && !checked) return <Loading />;
  return <Editor key={id} routine={routine} />;
}

function Editor({ routine }: { routine?: Routine }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const userId = useAuth().session?.user.id;
  const library = useExerciseLibrary((s) => s.exercises);
  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const trackingOf = (exerciseId: string) =>
    byId.get(exerciseId)?.tracking ??
    guessTracking(routine?.exercises.filter((ex) => ex.exerciseId === exerciseId).flatMap((ex) => ex.sets) ?? []);

  const [initial] = useState<Draft>(() =>
    routine ? toDraft(routine, trackingOf) : { id: randomUUID(), name: '', notes: '', exercises: [] },
  );
  const [draft, setDraft] = useState<Draft>(initial);
  // une routine neuve s'ouvre pliée ; un exercice ajouté seul s'ouvre pour régler ses séries
  const [openId, setOpenId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const dirty = snapshot(draft) !== snapshot(initial);

  const leave = useBack('/train');

  const updateExercise = (exId: string, fn: (ex: DraftExercise) => DraftExercise) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === exId ? fn(e) : e)) }));

  const move = (index: number, delta: -1 | 1) =>
    setDraft((d) => {
      const list = [...d.exercises];
      const j = index + delta;
      if (j < 0 || j >= list.length) return d;
      [list[index], list[j]] = [list[j], list[index]];
      return { ...d, exercises: normalizeSupersets(list) };
    });

  const supersets = supersetInfo(draft.exercises, theme.accentText);

  const addExercises = (list: LibraryExercise[]) => {
    const restPrefs = useWorkout.getState().restPrefs;
    const added = list.map((ex): DraftExercise => ({
      id: randomUUID(),
      exerciseId: ex.id,
      restSeconds: restPrefs[ex.id] ?? (ex.tracking === 'distance_duration' ? 0 : 90),
      notes: '',
      sets: [newDraftSet(), newDraftSet(), newDraftSet()],
    }));
    setDraft((d) => ({ ...d, exercises: [...d.exercises, ...added].slice(0, MAX_ROUTINE_EXERCISES) }));
    if (added.length === 1) setOpenId(added[0].id);
    setError(null);
  };

  const addPartner = (index: number, { exercise, place }: Partner, note: string) => {
    if (draft.exercises.length >= MAX_ROUTINE_EXERCISES) return;
    setDraft((d) => {
      const base = d.exercises[index];
      // même nombre de séries que l'exercice d'origine, pour les enchaîner une à une
      const count = Math.max(1, base.sets.filter((s) => s.type === 'normal').length);
      const list = [...d.exercises];
      const at = place === 'before' ? index : index + 1;
      list.splice(at, 0, {
        id: randomUUID(),
        exerciseId: exercise.id,
        restSeconds: base.restSeconds,
        notes: note,
        sets: Array.from({ length: count }, () => newDraftSet()),
        superset: base.superset ?? null,
      });
      return { ...d, exercises: linkWithNext(list, Math.min(index, at)) };
    });
  };

  const save = async () => {
    if (!userId) return;
    const name = draft.name.trim();
    if (!name) {
      setNameError(t('routines.editor.nameRequired'));
      return;
    }
    if (!draft.exercises.length) {
      setError(t('routines.editor.noExercise'));
      return;
    }
    if (!routine && useRoutines.getState().routines.length >= MAX_ROUTINES) {
      setError(t('routines.limit'));
      return;
    }
    const value: Routine = {
      folderId: routine?.folderId ?? null,
      id: draft.id,
      name,
      notes: draft.notes,
      exercises: draft.exercises.map((ex) => ({
        id: ex.id,
        exerciseId: ex.exerciseId,
        restSeconds: ex.restSeconds,
        notes: ex.notes,
        superset: ex.superset ?? null,
        sets: ex.sets.map((s) => ({ ...valuesToRoutineSet(s.type, s.values, trackingOf(ex.exerciseId)), rest: s.rest ?? null })),
      })),
    };
    setSaving(true);
    setError(null);
    const res = await useRoutines.getState().save(userId, value);
    setSaving(false);
    if (res.ok) return leave();
    setError(t(res.error === 'limit' ? 'routines.limit' : res.error === 'offline' ? 'routines.offline' : 'routines.error'));
  };

  return (
    <>
      <Page
        title={routine ? t('routines.editor.editTitle') : t('routines.editor.newTitle')}
        onBack={() => (dirty ? setConfirmLeave(true) : leave())}
        footer={
          <>
            {error ? (
              <Text tone="danger" variant="label" accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
            <Button label={t('routines.editor.save')} loading={saving} onPress={save} />
          </>
        }>
        <TextField
          label={t('routines.editor.name')}
          placeholder={t('routines.editor.namePlaceholder')}
          value={draft.name}
          onChangeText={(name) => {
            setDraft((d) => ({ ...d, name: name.slice(0, 80) }));
            setNameError(null);
          }}
          maxLength={80}
          error={nameError}
          returnKeyType="done"
        />

        <View style={[styles.list, { borderBottomColor: theme.line }]}>
          {draft.exercises.map((ex, i) => (
            <SupersetFrame key={ex.id} info={supersets[i]}>
              <RoutineExerciseEditor
                exercise={ex}
                open={openId === ex.id}
                onToggle={() => setOpenId((o) => (o === ex.id ? null : ex.id))}
                onChange={(fn) => updateExercise(ex.id, fn)}
                onRemove={() => setDraft((d) => ({ ...d, exercises: normalizeSupersets(d.exercises.filter((e) => e.id !== ex.id)) }))}
                onMove={(delta) => move(i, delta)}
                isFirst={i === 0}
                isLast={i === draft.exercises.length - 1}
                inSuperset={!!supersets[i]}
                linkedToNext={!!supersets[i] && !supersets[i]?.last}
                onLinkNext={() => setDraft((d) => ({ ...d, exercises: linkWithNext(d.exercises, i) }))}
                usedIds={draft.exercises.map((e) => e.exerciseId)}
                onPartner={(p, note) => addPartner(i, p, note)}
                onUnlink={() => setDraft((d) => ({ ...d, exercises: unlinkSuperset(d.exercises, i) }))}
              />
            </SupersetFrame>
          ))}
        </View>

        <Button
          label={t('workout.addExercise')}
          variant={draft.exercises.length ? 'ghost' : 'secondary'}
          disabled={draft.exercises.length >= MAX_ROUTINE_EXERCISES}
          onPress={() => setPickerOpen(true)}
        />

        <View style={styles.noteBlock}>
          <Text variant="label" tone="ink2">
            {t('routines.note')}
          </Text>
          <TextInput
            value={draft.notes}
            onChangeText={(v) => setDraft((d) => ({ ...d, notes: v.slice(0, 1000) }))}
            placeholder={t('routines.editor.notePlaceholder')}
            placeholderTextColor={theme.ink2}
            multiline
            maxLength={1000}
            accessibilityLabel={t('routines.note')}
            style={[styles.note, { color: theme.ink, backgroundColor: theme.input, minHeight: noteHeight(draft.notes) }]}
          />
        </View>
      </Page>

      <ExercisePicker visible={pickerOpen} onClose={() => setPickerOpen(false)} onAdd={addExercises} />

      <Sheet visible={confirmLeave} onClose={() => setConfirmLeave(false)} title={t('routines.editor.discardTitle')}>
        <Text tone="ink2" style={styles.sheetBody}>
          {t('routines.editor.discardBody')}
        </Text>
        <SheetAction label={t('routines.editor.keep')} onPress={() => setConfirmLeave(false)} />
        <SheetAction
          label={t('routines.editor.discard')}
          icon="trash-outline"
          danger
          onPress={() => {
            setConfirmLeave(false);
            leave();
          }}
        />
      </Sheet>
    </>
  );
}

function NotFound() {
  const { t } = useTranslation();
  const back = useBack('/train');
  return (
    <Page onBack={back}>
      <Text tone="ink2">{t('routines.editor.notFound')}</Text>
    </Page>
  );
}

function Loading() {
  const theme = useTheme();
  const back = useBack('/train');
  return (
    <Page onBack={back}>
      <ActivityIndicator color={theme.ink2} />
    </Page>
  );
}

const styles = StyleSheet.create({
  list: { borderBottomWidth: 1 },
  noteBlock: { gap: Spacing.two },
  note: { borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 10, fontFamily: Fonts.regular, fontSize: 15, lineHeight: 20 },
  sheetBody: { paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
});
