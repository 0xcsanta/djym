import Ionicons from '@expo/vector-icons/Ionicons';
import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import {
  newDraftSet,
  RoutineExerciseEditor,
  type DraftExercise,
} from '@/components/routine/routine-exercise-editor';
import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { ExercisePicker } from '@/components/workout/exercise-picker';
import { SupersetFrame } from '@/components/workout/superset-frame';
import { Fonts, MaxContentWidth, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary, type LibraryExercise } from '@/lib/exercises';
import {
  MAX_ROUTINE_EXERCISES,
  MAX_ROUTINES,
  routineSetValues,
  useRoutines,
  valuesToRoutineSet,
  type Routine,
} from '@/lib/routines';
import { linkWithNext, normalizeSupersets, supersetInfo, unlinkSuperset } from '@/lib/superset';
import type { Partner } from '@/lib/techniques';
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
      sets: ex.sets.map((s) => newDraftSet(s.type, clean(routineSetValues(s, tracking(ex.exerciseId))))),
    })),
  };
}

function clean<T extends Record<string, string | undefined>>(v: T): T {
  return Object.fromEntries(Object.entries(v).filter(([, x]) => x)) as T;
}

/** Contenu comparable (sans les clés internes des séries), pour savoir s'il y a des changements. */
const snapshot = (d: Draft) =>
  JSON.stringify({ ...d, exercises: d.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => [s.type, s.values]) })) });

export default function RoutineEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const routine = useRoutines((s) => (isNew ? undefined : s.routines.find((r) => r.id === id)));
  const library = useExerciseLibrary((s) => s.exercises);

  useEffect(() => {
    void useExerciseLibrary.getState().load();
  }, []);

  if (!isNew && !routine) return <NotFound />;
  // la bibliothèque donne le type de suivi de chaque exercice : on l'attend pour une routine existante
  if (!isNew && !library.length) return <Loading />;
  return <Editor key={id} routine={routine} />;
}

function Editor({ routine }: { routine?: Routine }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const library = useExerciseLibrary((s) => s.exercises);
  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const trackingOf = (exerciseId: string) => byId.get(exerciseId)?.tracking ?? 'weight_reps';

  const [initial] = useState<Draft>(() =>
    routine ? toDraft(routine, trackingOf) : { id: randomUUID(), name: '', notes: '', exercises: [] },
  );
  const [draft, setDraft] = useState<Draft>(initial);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const dirty = snapshot(draft) !== snapshot(initial);

  const leave = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/train', params: { section: 'routines' } }));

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

  const supersets = supersetInfo(draft.exercises, theme.primary);

  const addExercises = (list: LibraryExercise[]) => {
    const restPrefs = useWorkout.getState().restPrefs;
    setDraft((d) => ({
      ...d,
      exercises: [
        ...d.exercises,
        ...list.map((ex) => ({
          id: randomUUID(),
          exerciseId: ex.id,
          restSeconds: restPrefs[ex.id] ?? (ex.tracking === 'distance_duration' ? 0 : 90),
          notes: '',
          sets: [newDraftSet(), newDraftSet(), newDraftSet()],
        })),
      ].slice(0, MAX_ROUTINE_EXERCISES),
    }));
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
      id: draft.id,
      name,
      notes: draft.notes,
      exercises: draft.exercises.map((ex) => ({
        id: ex.id,
        exerciseId: ex.exerciseId,
        restSeconds: ex.restSeconds,
        notes: ex.notes,
        superset: ex.superset ?? null,
        sets: ex.sets.map((s) => valuesToRoutineSet(s.type, s.values, trackingOf(ex.exerciseId))),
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
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two, borderBottomColor: theme.line, backgroundColor: theme.surface }]}>
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => (dirty ? setConfirmLeave(true) : leave())}
            hitSlop={8}
            accessibilityRole="button"
            style={styles.headerBtn}>
            <Text variant="bodyStrong" tone="accentText">
              {t('workout.cancel')}
            </Text>
          </Pressable>
          <Text variant="bodyStrong" style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">
            {routine ? t('routines.editor.editTitle') : t('routines.editor.newTitle')}
          </Text>
          <Pressable
            onPress={save}
            disabled={saving}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ busy: saving }}
            style={[styles.headerBtn, styles.headerRight]}>
            {saving ? (
              <ActivityIndicator color={theme.accentText} />
            ) : (
              <Text variant="bodyStrong" style={{ color: theme.accentText, fontFamily: Fonts.bold }}>
                {t('routines.editor.save')}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        <View style={styles.pad}>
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
        </View>

        {error ? (
          <Text tone="danger" variant="label" style={styles.pad} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        {draft.exercises.length ? (
          <View style={[styles.list, { borderTopColor: theme.line }]}>
            {draft.exercises.map((ex, i) => (
              <SupersetFrame key={ex.id} info={supersets[i]}>
                <RoutineExerciseEditor
                  exercise={ex}
                  onChange={(fn) => updateExercise(ex.id, fn)}
                  onRemove={() =>
                    setDraft((d) => ({ ...d, exercises: normalizeSupersets(d.exercises.filter((e) => e.id !== ex.id)) }))
                  }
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
        ) : (
          <View style={styles.empty}>
            <Ionicons name="barbell-outline" size={28} color={theme.ink2} />
            <Text tone="ink2" style={styles.center}>
              {t('routines.editor.empty')}
            </Text>
          </View>
        )}

        <View style={[styles.pad, styles.add]}>
          <Button
            label={t('workout.addExercise')}
            variant={draft.exercises.length ? 'secondary' : 'primary'}
            icon={<Ionicons name="add" size={22} color={draft.exercises.length ? theme.ink : theme.onPrimary} />}
            disabled={draft.exercises.length >= MAX_ROUTINE_EXERCISES}
            onPress={() => setPickerOpen(true)}
          />
        </View>
      </ScrollView>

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
    </KeyboardAvoidingView>
  );
}

function NotFound() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  return (
    <View style={[styles.flex, styles.centered, { backgroundColor: theme.bg }]}>
      <Text tone="ink2">{t('routines.editor.notFound')}</Text>
      <Button variant="secondary" label={t('routines.editor.back')} onPress={() => router.replace({ pathname: '/train', params: { section: 'routines' } })} />
    </View>
  );
}

function Loading() {
  const theme = useTheme();
  return (
    <View style={[styles.flex, styles.centered, { backgroundColor: theme.bg }]}>
      <ActivityIndicator color={theme.ink2} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  center: { textAlign: 'center' },
  header: { borderBottomWidth: 1 },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget + 8,
    paddingHorizontal: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  headerBtn: { minWidth: 96, minHeight: TouchTarget, justifyContent: 'center', paddingHorizontal: Spacing.two },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { flex: 1, textAlign: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingTop: Spacing.three, gap: Spacing.three },
  pad: { paddingHorizontal: Spacing.three },
  list: { borderTopWidth: 1 },
  empty: { alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.five, paddingVertical: Spacing.four },
  add: { paddingTop: Spacing.two },
  sheetBody: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
