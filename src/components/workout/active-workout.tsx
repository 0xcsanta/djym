import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { ExerciseCard } from '@/components/workout/exercise-card';
import { ExercisePicker } from '@/components/workout/exercise-picker';
import { RestBar } from '@/components/workout/rest-bar';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useExerciseLibrary } from '@/lib/exercises';
import { formatElapsed, formatNumber, parseNumber } from '@/lib/workout-math';
import { useWorkout, type ActiveWorkout as Workout } from '@/lib/workout-store';

function summary(w: Workout) {
  let volume = 0;
  let done = 0;
  let total = 0;
  let records = 0;
  for (const ex of w.exercises) {
    for (const s of ex.sets) {
      total += 1;
      if (!s.done) continue;
      done += 1;
      if (s.record) records += 1;
      if (ex.tracking === 'weight_reps') {
        volume += (parseNumber(s.values.weight) ?? 0) * (parseNumber(s.values.reps) ?? 0);
      }
    }
  }
  return { volume, done, total, records };
}

export function ActiveWorkout({ workout }: { workout: Workout }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const now = useNow(1000);
  const { addExercises, discard, finish, loadHistory } = useWorkout.getState();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [name, setName] = useState(workout.name);
  const [finishError, setFinishError] = useState<string | null>(null);
  const stats = useMemo(() => summary(workout), [workout]);
  const lang = i18n.language;
  const elapsed = formatElapsed(now - new Date(workout.startedAt).getTime());

  // au retour dans l'app : « Dernière fois » et records à jour si le réseau est là
  useEffect(() => {
    void loadHistory(workout.exercises.map((e) => e.exerciseId));
    void useExerciseLibrary.getState().load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seulement à l'ouverture
  }, []);

  const openFinish = () => {
    setName(workout.name);
    setFinishError(null);
    setFinishOpen(true);
  };

  const save = () => {
    const res = finish(name);
    if (!res.ok) setFinishError(t('workout.nothingDone'));
    else setFinishOpen(false);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.inner, { paddingTop: insets.top + Spacing.two }]}>
        <View style={styles.head}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('workout.minimize')}
            style={[styles.minimize, { backgroundColor: theme.surface2 }]}>
            <Ionicons name="chevron-down" size={22} color={theme.ink} />
          </Pressable>
          <View style={styles.flex}>
            <Text variant="heading" numberOfLines={1}>
              {workout.name}
            </Text>
            <Text variant="caption" tone="ink2" style={styles.tabular}>
              {elapsed}
            </Text>
          </View>
          <Button label={t('workout.finish')} onPress={openFinish} />
        </View>

        <View style={[styles.stats, { borderBottomColor: theme.line }]}>
          {[
            { value: `${formatNumber(Math.round(stats.volume), lang)} kg`, label: t('workout.volume') },
            { value: `${stats.done} / ${stats.total}`, label: t('workout.sets') },
            { value: String(stats.records), label: t('workout.records') },
          ].map((s, i) => (
            <View key={s.label} style={[styles.stat, i > 0 && { borderLeftColor: theme.line, borderLeftWidth: 1, paddingLeft: 12 }]}>
              <Text variant="number" style={styles.statValue}>
                {s.value}
              </Text>
              <Text variant="caption" tone="ink2">
                {s.label}
              </Text>
            </View>
          ))}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          {workout.exercises.length === 0 ? (
            <Text tone="ink2" style={styles.empty}>
              {t('workout.emptyExercises')}
            </Text>
          ) : null}
          {workout.exercises.map((ex, i) => (
            <View key={ex.id} style={i > 0 && { borderTopWidth: 6, borderTopColor: theme.surface2 }}>
              <ExerciseCard exercise={ex} />
            </View>
          ))}

          <View style={styles.actions}>
            <Button
              label={t('workout.addExercise')}
              icon={<Ionicons name="add" size={20} color={theme.onPrimary} />}
              onPress={() => setPickerOpen(true)}
            />
            <Button variant="ghost" label={t('workout.discard')} onPress={() => setDiscardOpen(true)} />
          </View>
        </ScrollView>

        <RestBar />
      </View>

      <ExercisePicker visible={pickerOpen} onClose={() => setPickerOpen(false)} onAdd={addExercises} />

      <Sheet visible={finishOpen} onClose={() => setFinishOpen(false)} title={t('workout.finishTitle')}>
        <View style={styles.sheetBody}>
          <TextField label={t('workout.name')} value={name} onChangeText={setName} maxLength={80} />
          <View style={[styles.recap, { backgroundColor: theme.surface2 }]}>
            {[
              { value: elapsed, label: t('workout.duration') },
              { value: `${formatNumber(Math.round(stats.volume), lang)} kg`, label: t('workout.volume') },
              { value: String(stats.done), label: t('workout.sets') },
            ].map((s) => (
              <View key={s.label} style={styles.flex}>
                <Text variant="bodyStrong">{s.value}</Text>
                <Text variant="caption" tone="ink2">
                  {s.label}
                </Text>
              </View>
            ))}
          </View>
          {stats.total - stats.done > 0 && stats.done > 0 ? (
            <Text variant="caption" tone="ink2">
              {t('workout.unfinishedSets', { count: stats.total - stats.done })}
            </Text>
          ) : null}
          {finishError ? (
            <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
              {finishError}
            </Text>
          ) : null}
          <Button label={t('workout.save')} onPress={save} />
          <Button variant="ghost" label={t('workout.cancel')} onPress={() => setFinishOpen(false)} />
        </View>
      </Sheet>

      <Sheet visible={discardOpen} onClose={() => setDiscardOpen(false)} title={t('workout.discardTitle')}>
        <View style={styles.sheetBody}>
          <Text tone="ink2">{t('workout.discardBody')}</Text>
          <Pressable
            onPress={() => {
              setDiscardOpen(false);
              discard();
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.danger, { backgroundColor: theme.dangerSurface, opacity: pressed ? 0.8 : 1 }]}>
            <Text variant="bodyStrong" tone="danger">
              {t('workout.discard')}
            </Text>
          </Pressable>
          <Button variant="ghost" label={t('workout.cancel')} onPress={() => setDiscardOpen(false)} />
        </View>
      </Sheet>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inner: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
  minimize: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: Spacing.three, paddingBottom: 10 },
  stats: { flexDirection: 'row', paddingHorizontal: Spacing.three, paddingBottom: 12, borderBottomWidth: 1 },
  stat: { flex: 1 },
  statValue: { fontSize: 19, lineHeight: 24 },
  scroll: { paddingBottom: Spacing.five },
  empty: { textAlign: 'center', padding: Spacing.five },
  actions: { gap: Spacing.two, padding: Spacing.three, paddingTop: Spacing.four },
  sheetBody: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingTop: Spacing.one },
  recap: { flexDirection: 'row', borderRadius: Radius.md, padding: 12, gap: 8 },
  danger: { minHeight: 52, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
});
