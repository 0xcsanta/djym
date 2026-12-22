import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { exerciseName, mediaUrls, useExerciseLibrary, type Tracking } from '@/lib/exercises';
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
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const library = useExerciseLibrary((s) => s.exercises);
  const [workout, setWorkout] = useState<LoggedWorkout | null | 'missing'>(null);
  const [failed, setFailed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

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
        return `${fmt(s.weight_kg ?? 0)} kg × ${s.reps ?? 0}`;
      case 'reps':
        return `× ${s.reps ?? 0}`;
      case 'duration':
        return `${s.duration_seconds ?? 0} s`;
      default:
        return [
          s.distance_m !== null ? `${fmt(s.distance_m / 1000)} km` : null,
          s.duration_seconds !== null ? `${fmt(s.duration_seconds / 60, 1)} min` : null,
        ]
          .filter(Boolean)
          .join(' · ');
    }
  };

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + Spacing.two, backgroundColor: theme.surface, borderBottomColor: theme.line }]}>
      <View style={styles.headerInner}>
        <Pressable onPress={leave} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('log.back')} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={26} color={theme.accentText} />
        </Pressable>
        <Text variant="bodyStrong" style={styles.headerTitle} accessibilityRole="header">
          {t('log.title')}
        </Text>
        <View style={[styles.headerBtn, styles.headerRight]}>
          {workout && workout !== 'missing' ? (
            <Pressable onPress={() => setMenuOpen(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('log.delete')}>
              <Ionicons name="ellipsis-horizontal" size={24} color={theme.accentText} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );

  if (workout === null || workout === 'missing') {
    return (
      <View style={[styles.flex, { backgroundColor: theme.bg }]}>
        {header}
        <View style={styles.centered}>
          {failed ? (
            <Text tone="ink2">{t('log.loadError')}</Text>
          ) : workout === 'missing' ? (
            <>
              <Text tone="ink2">{t('log.notFound')}</Text>
              <Button variant="secondary" label={t('log.back')} onPress={leave} />
            </>
          ) : (
            <ActivityIndicator color={theme.ink2} />
          )}
        </View>
      </View>
    );
  }

  const groups = supersetInfo(
    workout.workout_exercises.map((e) => ({ superset: e.superset_group })),
    theme.primary,
  );

  const volume = workoutVolume(workout);
  const date = new Intl.DateTimeFormat(lang, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(workout.started_at));

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      {header}
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        <View>
          <Text variant="title">{workout.name}</Text>
          <Text tone="ink2" style={styles.capitalize}>
            {date}
          </Text>
        </View>

        <View style={styles.stats}>
          <Stat label={t('home.stats.duration')} value={formatMinutes(workoutMinutes(workout))} />
          <Stat label={t('home.stats.volume')} value={`${formatNumber(Math.round(volume), lang)} kg`} />
          <Stat label={t('home.stats.sets')} value={String(workoutSets(workout))} />
        </View>

        {error ? (
          <Text tone="danger" variant="label">
            {error}
          </Text>
        ) : null}

        {workout.workout_exercises.map((ex, exIndex) => {
          const group = groups[exIndex];
          const lib = byId.get(ex.exercise_id);
          const tracking: Tracking = lib?.tracking ?? 'weight_reps';
          const media = mediaUrls(lib);
          return (
            <View
              key={ex.id}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.line },
                group ? { borderLeftWidth: 4, borderLeftColor: group.color } : null,
              ]}>
              {group ? (
                <Text variant="caption" style={{ color: group.color, fontFamily: Fonts.bold }}>
                  {t(group.size >= 3 ? 'superset.circuit' : 'superset.superset', { letter: group.letter, count: group.size })}
                </Text>
              ) : null}
              <Pressable
                onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.exercise_id } })}
                disabled={!lib}
                accessibilityRole="button"
                style={styles.exHead}>
                {media.length ? <ExerciseAnimation urls={media} label="" animate={false} style={styles.thumb} /> : null}
                <Text variant="heading" style={[styles.flex, { color: theme.accentText }]} numberOfLines={2}>
                  <MorphoMark slug={lib?.slug} marks={marks} size={16} />
                  {lib ? exerciseName(lib, lang) : t('routines.unknownExercise')}
                </Text>
              </Pressable>
              {ex.notes ? <Text tone="ink2">{ex.notes}</Text> : null}
              {ex.sets.map((s, i) => {
                const warm = s.set_type === 'warmup';
                const label =
                  s.set_type === 'normal'
                    ? String(ex.sets.slice(0, i + 1).filter((x) => x.set_type !== 'warmup').length)
                    : t(`workout.setShort.${s.set_type}`);
                return (
                  <View key={i} style={[styles.setRow, i % 2 === 0 && { backgroundColor: theme.surface2 }]}>
                    <Text
                      variant="label"
                      style={[
                        styles.setLabel,
                        { color: warm ? theme.warmup : s.set_type === 'normal' ? theme.ink : theme.danger },
                      ]}>
                      {label}
                    </Text>
                    <Text tone={warm ? 'ink2' : 'ink'}>{setText(s, tracking)}</Text>
                  </View>
                );
              })}
            </View>
          );
        })}

        {deleting ? <ActivityIndicator color={theme.ink2} /> : null}
      </ScrollView>

      <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)}>
        <SheetAction
          label={t('log.delete')}
          icon="trash-outline"
          danger
          onPress={() => {
            setMenuOpen(false);
            setConfirm(true);
          }}
        />
      </Sheet>

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title={t('log.deleteTitle')}>
        <Text tone="ink2" style={styles.sheetBody}>
          {t('log.deleteBody')}
        </Text>
        <SheetAction label={t('log.delete')} icon="trash-outline" danger onPress={remove} />
        <SheetAction label={t('workout.cancel')} onPress={() => setConfirm(false)} />
      </Sheet>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Text variant="caption" tone="ink2">
        {label}
      </Text>
      <Text variant="number" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  capitalize: { textTransform: 'capitalize' },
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
  headerBtn: { minWidth: 64, minHeight: TouchTarget, justifyContent: 'center', paddingHorizontal: Spacing.one },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { flex: 1, textAlign: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.three, gap: Spacing.three },
  stats: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, borderWidth: 1, borderRadius: Radius.md, padding: 12, gap: 2 },
  card: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
  exHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: TouchTarget },
  thumb: { width: 44, height: 44, borderRadius: Radius.sm },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 8, paddingHorizontal: 8, borderRadius: Radius.sm },
  setLabel: { width: 24, textAlign: 'center', fontFamily: Fonts.displayBold },
  sheetBody: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
