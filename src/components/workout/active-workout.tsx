import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Vibration, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { CoachPrompt } from '@/components/coach/coach-prompt';
import { WeakPointBanner } from '@/components/coach/weak-point-banner';
import { Button } from '@/components/ui/button';
import { Row } from '@/components/ui/list';
import { IconButton } from '@/components/ui/page';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { ExerciseFocus } from '@/components/workout/exercise-focus';
import { ExercisePicker } from '@/components/workout/exercise-picker';
import { RestBar } from '@/components/workout/rest-bar';
import { SupersetFrame } from '@/components/workout/superset-frame';
import { MaxContentWidth, PagePadding, Spacing, TouchTarget } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { cycleStatus, useUserCycle } from '@/lib/cycle';
import { useExerciseLibrary } from '@/lib/exercises';
import { usePrefs } from '@/lib/prefs';
import { supersetInfo } from '@/lib/superset';
import { firstToDo, focusAfter } from '@/lib/workout-focus';
import { formatElapsed, formatNumber, formatTimer, parseNumber } from '@/lib/workout-math';
import { useWorkout, type ActiveWorkout as Workout } from '@/lib/workout-store';
import { zonesOfExercises } from '@/lib/zones';

type ViewRef = ComponentRef<typeof View>;

function summary(w: Workout) {
  let volume = 0;
  let done = 0;
  let total = 0;
  for (const ex of w.exercises) {
    for (const s of ex.sets) {
      total += 1;
      if (!s.done) continue;
      done += 1;
      if (ex.tracking === 'weight_reps') volume += (parseNumber(s.values.weight) ?? 0) * (parseNumber(s.values.reps) ?? 0);
    }
  }
  return { volume, done, total };
}

/** Séance en cours : un exercice ouvert à la fois, les autres attendent en une ligne. */
export function ActiveWorkout({ workout }: { workout: Workout }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const now = useNow(1000);
  const { addExercises, discard, finish, loadHistory } = useWorkout.getState();
  const lang = i18n.language;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sheet, setSheet] = useState<'finish' | 'discard' | null>(null);
  const [name, setName] = useState(workout.name);
  const [finishError, setFinishError] = useState<string | null>(null);
  const stats = useMemo(() => summary(workout), [workout]);
  const supersets = supersetInfo(workout.exercises, theme.accentText);
  const cycle = cycleStatus(useUserCycle(workout.userId));
  const elapsed = now - new Date(workout.startedAt).getTime();
  const allDone = stats.total > 0 && stats.done === stats.total;

  // exercice ouvert : celui qu'on a choisi, sinon le premier où il reste une série
  const [chosen, setChosen] = useState<string | null>(null);
  const openId = workout.exercises.some((e) => e.id === chosen) ? chosen : firstToDo(workout.exercises);
  const scroll = useRef<ScrollViewInstance>(null);
  const content = useRef<ViewRef>(null);
  const items = useRef(new Map<string, ViewRef>());
  const firstOpen = useRef(true);
  useEffect(() => {
    if (firstOpen.current) {
      firstOpen.current = false;
      if (!openId || workout.exercises[0]?.id === openId) return;
    }
    // l'exercice ouvert remonte en haut de l'écran, une fois les autres repliés
    const id = setTimeout(() => {
      const box = content.current;
      if (!openId || !box) return scroll.current?.scrollToEnd({ animated: true });
      items.current.get(openId)?.measureLayout(box, (_x, y) => scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: true }));
    }, 60);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seulement quand l'exercice ouvert change
  }, [openId]);

  // nouveau record validé : bandeau quelques secondes + vibration
  const [recordToast, setRecordToast] = useState<string | null>(null);
  const recordCounts = useRef<Record<string, number> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );
  useEffect(() => {
    const counts: Record<string, number> = {};
    for (const ex of workout.exercises) counts[ex.id] = ex.sets.filter((s) => s.done && s.record).length;
    const prev = recordCounts.current;
    recordCounts.current = counts;
    if (!prev) return;
    const ex = workout.exercises.find((e) => counts[e.id] > (prev[e.id] ?? 0));
    if (!ex) return;
    setRecordToast(lang.startsWith('fr') ? ex.names.fr : ex.names.en);
    Vibration.vibrate([0, 80, 60, 80]);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setRecordToast(null), 3500);
  }, [workout.exercises, lang]);

  // proposé une fois, au lancement de la séance
  const askWarmup = useWorkout((s) => s.askWarmup);
  const warmupPrompt = usePrefs((s) => s.warmupPrompt);
  const library = useExerciseLibrary((s) => s.exercises);
  const zones = useMemo(
    () =>
      zonesOfExercises(
        workout.exercises.map((e) => e.exerciseId),
        library,
      ),
    [workout.exercises, library],
  );

  // au retour dans l'app : « Dernière fois » et records à jour si le réseau est là
  useEffect(() => {
    void loadHistory(workout.exercises.map((e) => e.exerciseId));
    void useExerciseLibrary.getState().load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seulement à l'ouverture
  }, []);

  const openFinish = () => {
    setName(workout.name);
    setFinishError(null);
    setSheet('finish');
  };
  const save = () => {
    const res = finish(name);
    if (!res.ok) setFinishError(t('workout.nothingDone'));
    else setSheet(null);
  };

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: theme.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.inner, { paddingTop: insets.top + Spacing.one }]}>
        <View style={styles.head}>
          <IconButton
            icon="chevron-down"
            label={t('workout.minimize')}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
          <Text variant="heading" style={styles.timer} accessibilityLabel={`${t('workout.duration')} ${formatElapsed(elapsed)}`}>
            {formatTimer(elapsed)}
          </Text>
          <Pressable onPress={openFinish} accessibilityRole="button" style={({ pressed }) => [styles.finish, pressed && { opacity: 0.6 }]}>
            <Text variant="bodyStrong" tone="accentText">
              {t('workout.finish')}
            </Text>
          </Pressable>
        </View>
        <View
          style={[styles.progress, { backgroundColor: theme.surface2 }]}
          accessibilityRole="progressbar"
          accessibilityLabel={t('workout.setsDone', { done: stats.done, total: stats.total })}>
          <View
            style={[styles.fill, { backgroundColor: theme.primary, width: `${stats.total ? (stats.done / stats.total) * 100 : 0}%` }]}
          />
        </View>

        <ScrollView ref={scroll} style={styles.flex} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View ref={content} style={styles.content}>
            {cycle?.deload ? (
              <Text variant="label" tone="ink2" style={styles.banner}>
                {t('cycle.deloadBanner')}
              </Text>
            ) : null}
            <WeakPointBanner workout={workout} zones={zones} />

            {workout.exercises.length === 0 ? (
              <View style={styles.empty}>
                <Text tone="ink2">{t('workout.emptyExercises')}</Text>
                <Button label={t('workout.addExercise')} onPress={() => setPickerOpen(true)} />
              </View>
            ) : null}

            {workout.exercises.map((ex, i) => {
              const info = supersets[i];
              const done = ex.sets.filter((s) => s.done).length;
              const finished = ex.sets.length > 0 && done === ex.sets.length;
              return (
                <View
                  key={ex.id}
                  collapsable={false}
                  ref={(node) => {
                    if (node) items.current.set(ex.id, node);
                    else items.current.delete(ex.id);
                  }}>
                  <SupersetFrame info={info}>
                    {ex.id === openId ? (
                      <ExerciseFocus
                        exercise={ex}
                        position={{
                          first: i === 0,
                          last: i === workout.exercises.length - 1,
                          inSuperset: !!info,
                          linkedToNext: !!info && !info.last,
                        }}
                        deload={!!cycle?.deload}
                        onValidated={(setId) => setChosen(focusAfter(useWorkout.getState().active?.exercises ?? [], ex.id, setId))}
                      />
                    ) : (
                      <Row
                        label={lang.startsWith('fr') ? ex.names.fr : ex.names.en}
                        value={finished ? t('workout.exerciseDone') : t('workout.setsCount', { done, total: ex.sets.length })}
                        valueTone={finished ? 'okText' : 'ink2'}
                        onPress={() => setChosen(ex.id)}
                      />
                    )}
                  </SupersetFrame>
                </View>
              );
            })}

            {workout.exercises.length ? (
              <View style={[styles.after, { borderTopColor: theme.line }]}>
                {allDone ? <Button label={t('workout.finishTitle')} onPress={openFinish} /> : null}
                <Button variant="ghost" label={t('workout.addExercise')} onPress={() => setPickerOpen(true)} />
              </View>
            ) : null}
          </View>
        </ScrollView>

        <RestBar />

        {recordToast ? (
          <View
            pointerEvents="none"
            accessibilityLiveRegion="polite"
            style={[styles.toast, { top: insets.top + 60, backgroundColor: theme.warmup }]}>
            <Ionicons name="trophy" size={20} color="#1A1400" />
            <View style={styles.shrink}>
              <Text variant="bodyStrong" style={styles.toastText}>
                {t('workout.recordToast')}
              </Text>
              <Text variant="caption" style={styles.toastText} numberOfLines={1}>
                {recordToast}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <CoachPrompt kind="warmup" visible={askWarmup && warmupPrompt} zones={zones} onClose={() => useWorkout.getState().clearAskWarmup()} />

      <ExercisePicker visible={pickerOpen} onClose={() => setPickerOpen(false)} onAdd={addExercises} />

      <Sheet visible={sheet === 'finish'} onClose={() => setSheet(null)} title={t('workout.finishTitle')}>
        <View style={styles.sheetBody}>
          <Text tone="ink2">
            {t('workout.recap', {
              count: stats.done,
              time: formatElapsed(elapsed),
              volume: formatNumber(Math.round(stats.volume), lang),
            })}{' '}
            {stats.total > stats.done && stats.done > 0 ? t('workout.unfinishedSets', { count: stats.total - stats.done }) : ''}
          </Text>
          <TextField label={t('workout.name')} value={name} onChangeText={setName} maxLength={80} />
          {finishError ? (
            <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
              {finishError}
            </Text>
          ) : null}
          <View>
            <Button label={t('workout.save')} onPress={save} />
            <Button variant="ghost" label={t('workout.discard')} onPress={() => setSheet('discard')} />
          </View>
        </View>
      </Sheet>

      <Sheet visible={sheet === 'discard'} onClose={() => setSheet(null)} title={t('workout.discardTitle')}>
        <View style={styles.sheetBody}>
          <Text tone="ink2">{t('workout.discardBody')}</Text>
          <View>
            <Button
              variant="danger"
              label={t('workout.discard')}
              onPress={() => {
                setSheet(null);
                discard();
              }}
            />
            <Button variant="ghost" label={t('workout.keepGoing')} onPress={() => setSheet(null)} />
          </View>
        </View>
      </Sheet>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  inner: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.two },
  timer: { flex: 1, textAlign: 'center', fontVariant: ['tabular-nums'], marginLeft: 40 },
  finish: { minHeight: TouchTarget, minWidth: 84, paddingHorizontal: 10, alignItems: 'flex-end', justifyContent: 'center' },
  progress: { height: 3, marginTop: Spacing.one },
  fill: { height: '100%' },
  content: { paddingHorizontal: PagePadding, paddingBottom: Spacing.five },
  banner: { paddingTop: 12 },
  empty: { gap: Spacing.three, paddingVertical: Spacing.four },
  after: { borderTopWidth: 1, paddingTop: Spacing.three },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    maxWidth: '90%',
  },
  toastText: { color: '#1A1400' },
  sheetBody: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingTop: Spacing.one },
});
