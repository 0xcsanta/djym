import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { ExerciseGuide } from '@/components/exercise/exercise-guide';
import { ProgressChart, type ChartPoint } from '@/components/exercise/progress-chart';
import { ExerciseMorphoCard } from '@/components/morphology/exercise-morpho-card';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { exerciseName, mediaUrls, useLibraryExercise, type Tracking } from '@/lib/exercises';
import { supabase } from '@/lib/supabase';
import { estimated1RM, formatNumber } from '@/lib/workout-math';
import type { HistorySet } from '@/lib/workout-store';

type Session = { workout_id: string; workout_name: string; started_at: string; sets: HistorySet[] };

const PAGE = 10;

const n = (v: number | string | null) => (v === null ? null : Number(v));

export type Metric = 'e1rm' | 'weight' | 'volume' | 'reps' | 'totalReps' | 'duration' | 'distance' | 'minutes';

/** Courbes proposées selon ce que l'exercice note. La première qui a 2 points s'affiche. */
const METRICS: Record<Tracking, Metric[]> = {
  weight_reps: ['e1rm', 'weight', 'volume', 'reps'],
  reps: ['reps', 'totalReps'],
  duration: ['duration'],
  distance_duration: ['distance', 'minutes'],
};

/** Valeur d'une séance pour une courbe (séries d'échauffement exclues). */
function sessionValue(s: Session, metric: Metric): number | null {
  const work = s.sets.filter((x) => x.set_type !== 'warmup');
  const each = (f: (x: HistorySet) => number | null) =>
    work.map(f).filter((v): v is number => v !== null && v > 0);
  const max = (vals: number[]) => (vals.length ? Math.max(...vals) : null);
  const sum = (vals: number[]) => (vals.length ? vals.reduce((a, b) => a + b, 0) : null);
  switch (metric) {
    case 'e1rm':
      // au-delà de 30 reps, la formule ne veut plus rien dire
      return max(each((x) => ((n(x.reps) ?? 0) <= 30 ? estimated1RM(n(x.weight_kg), n(x.reps)) : null)));
    case 'weight':
      return max(each((x) => ((n(x.reps) ?? 0) >= 1 ? n(x.weight_kg) : null)));
    case 'volume':
      return sum(each((x) => (n(x.weight_kg) ?? 0) * (n(x.reps) ?? 0)));
    case 'reps':
      return max(each((x) => n(x.reps)));
    case 'totalReps':
      return sum(each((x) => n(x.reps)));
    case 'duration':
      return max(each((x) => n(x.duration_seconds)));
    case 'distance':
      return sum(each((x) => (n(x.distance_m) === null ? null : (n(x.distance_m) as number) / 1000)));
    case 'minutes':
      return sum(each((x) => (n(x.duration_seconds) === null ? null : (n(x.duration_seconds) as number) / 60)));
  }
}

function seriesFor(sessions: Session[], metric: Metric): ChartPoint[] {
  return sessions
    .slice(0, 30)
    .map((s) => ({ date: new Date(s.started_at), value: sessionValue(s, metric) }))
    .filter((p): p is ChartPoint => p.value !== null)
    .reverse();
}

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const exercise = useLibraryExercise(id);
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const lang = i18n.language;

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void supabase.rpc('exercise_sessions', { p_exercise_id: id, p_limit: 100 }).then(({ data, error }) => {
        if (!alive) return;
        if (error || !data) setFailed(true);
        else {
          setFailed(false);
          setSessions(data as Session[]);
        }
      });
      return () => {
        alive = false;
      };
    }, [id]),
  );

  const tracking: Tracking = exercise?.tracking ?? 'weight_reps';

  const stats = useMemo(() => {
    if (!sessions?.length) return null;
    let bestE1rm = 0;
    let bestSet: HistorySet | null = null;
    let bestWeight = 0;
    let maxReps = 0;
    let maxDuration = 0;
    let maxDistance = 0;
    for (const s of sessions) {
      for (const x of s.sets) {
        if (x.set_type === 'warmup') continue;
        const w = n(x.weight_kg) ?? 0;
        const r = n(x.reps) ?? 0;
        const e = r <= 30 ? (estimated1RM(w, r) ?? 0) : 0;
        if (e > bestE1rm) {
          bestE1rm = e;
          bestSet = x;
        }
        if (r >= 1) bestWeight = Math.max(bestWeight, w);
        maxReps = Math.max(maxReps, r);
        maxDuration = Math.max(maxDuration, n(x.duration_seconds) ?? 0);
        maxDistance = Math.max(maxDistance, (n(x.distance_m) ?? 0) / 1000);
      }
    }
    return { bestE1rm, bestSet, bestWeight, maxReps, maxDuration, maxDistance, count: sessions.length };
  }, [sessions]);

  const metrics = METRICS[tracking];
  const [picked, setPicked] = useState<Metric | null>(null);
  const series = useMemo(
    () => Object.fromEntries(metrics.map((m) => [m, seriesFor(sessions ?? [], m)])) as Record<Metric, ChartPoint[]>,
    [sessions, metrics],
  );
  const metric = picked ?? metrics.find((m) => series[m].length >= 2) ?? metrics[0];
  const points = series[metric];

  const fmt = (v: number, d = 1) => formatNumber(Math.round(v * 10 ** d) / 10 ** d, lang);

  const setText = (x: HistorySet) => {
    switch (tracking) {
      case 'weight_reps':
        return `${fmt(n(x.weight_kg) ?? 0, 2)} kg × ${n(x.reps) ?? 0}`;
      case 'reps':
        return `× ${n(x.reps) ?? 0}`;
      case 'duration':
        return `${n(x.duration_seconds) ?? 0} s`;
      case 'distance_duration': {
        const km = n(x.distance_m);
        const sec = n(x.duration_seconds);
        return [km !== null ? `${fmt(km / 1000, 2)} km` : null, sec !== null ? `${fmt(sec / 60)} min` : null]
          .filter(Boolean)
          .join(' · ');
      }
    }
  };

  if (!exercise) {
    return (
      <View style={[styles.flex, styles.centered, { backgroundColor: theme.bg }]}>
        <Text tone="ink2">{t('exercises.detail.notFound')}</Text>
        <Button variant="secondary" label={t('exercises.detail.back')} onPress={() => router.replace({ pathname: '/train', params: { section: 'exercises' } })} />
      </View>
    );
  }

  const name = exerciseName(exercise, lang);
  const media = mediaUrls(exercise);
  const secondary = exercise.secondary_muscles.filter((m) => m !== exercise.primary_muscle);
  const dateFmt = new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });

  const statCards: { label: string; value: string }[] = stats
    ? tracking === 'weight_reps'
      ? [
          { label: t('exercises.detail.bestE1rm'), value: `${fmt(stats.bestE1rm)} kg` },
          { label: t('exercises.detail.bestWeight'), value: `${fmt(stats.bestWeight, 2)} kg` },
          { label: t('exercises.detail.bestSet'), value: stats.bestSet ? setText(stats.bestSet) : '–' },
          { label: t('exercises.detail.sessions'), value: String(stats.count) },
        ]
      : tracking === 'reps'
        ? [
            { label: t('exercises.detail.maxReps'), value: String(stats.maxReps) },
            { label: t('exercises.detail.sessions'), value: String(stats.count) },
          ]
        : tracking === 'duration'
          ? [
              { label: t('exercises.detail.maxDuration'), value: `${stats.maxDuration} s` },
              { label: t('exercises.detail.sessions'), value: String(stats.count) },
            ]
          : [
              { label: t('exercises.detail.maxDistance'), value: `${fmt(stats.maxDistance, 2)} km` },
              { label: t('exercises.detail.sessions'), value: String(stats.count) },
            ]
    : [];

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two, backgroundColor: theme.surface, borderBottomColor: theme.line }]}>
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/train', params: { section: 'exercises' } }))}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('exercises.detail.back')}
            style={styles.headerBtn}>
            <Ionicons name="chevron-back" size={26} color={theme.accentText} />
          </Pressable>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.headerTitle} accessibilityRole="header">
            {name}
          </Text>
          <View style={[styles.headerBtn, styles.headerRight]}>
            {exercise.owner_id ? (
              <Pressable
                onPress={() => router.push({ pathname: '/exercise/edit', params: { id: exercise.id } })}
                hitSlop={8}
                accessibilityRole="button">
                <Text variant="bodyStrong" style={{ color: theme.accentText, fontFamily: Fonts.bold }}>
                  {t('exercises.detail.edit')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        {media.length ? (
          <View style={styles.gap1}>
            <ExerciseAnimation urls={media} label={name} style={styles.animation} />
            <Text variant="caption" tone="ink2">
              {t('exercise.credit')}
            </Text>
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Fact label={t('exercise.primary')} value={t(`muscles.${exercise.primary_muscle}`)} />
          {secondary.length ? (
            <Fact label={t('exercise.secondary')} value={secondary.map((m) => t(`muscles.${m}`)).join(', ')} />
          ) : null}
          <Fact label={t('exercise.equipment')} value={t(`equipment.${exercise.equipment}`)} />
        </View>

        <ExerciseMorphoCard slug={exercise.slug} />

        <ExerciseGuide exercise={exercise} />

        {sessions === null && !failed ? (
          <ActivityIndicator color={theme.ink2} style={styles.loader} />
        ) : failed && !sessions ? (
          <Text tone="ink2">{t('exercises.detail.loadError')}</Text>
        ) : !sessions?.length ? (
          <View style={[styles.empty, { borderColor: theme.line }]}>
            <Ionicons name="trending-up" size={28} color={theme.ink2} />
            <Text tone="ink2" style={styles.center}>
              {t('exercises.detail.empty')}
            </Text>
          </View>
        ) : (
          <>
            <Text variant="heading" accessibilityRole="header">
              {t('exercises.detail.records')}
            </Text>
            <View style={styles.stats}>
              {statCards.map((c) => (
                <View key={c.label} style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                  <Text variant="caption" tone="ink2">
                    {c.label}
                  </Text>
                  <Text variant="number" style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                    {c.value}
                  </Text>
                </View>
              ))}
            </View>

            <Text variant="heading" accessibilityRole="header">
              {t('exercises.detail.progress')}
            </Text>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              {metrics.length > 1 ? (
                <View style={styles.metrics}>
                  {metrics.map((m) => {
                    const on = m === metric;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setPicked(m)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        style={[styles.metric, { backgroundColor: on ? theme.ink : theme.surface2 }]}>
                        <Text variant="label" style={{ color: on ? theme.bg : theme.ink2, fontFamily: Fonts.semibold }}>
                          {t(`exercises.detail.metrics.${m}`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
              <Text variant="label" tone="ink2">
                {t(`exercises.detail.metricTitles.${metric}`)}
              </Text>
              {points.length >= 2 ? (
                <ProgressChart points={points} lang={lang} label={t(`exercises.detail.metricTitles.${metric}`)} />
              ) : (
                <Text tone="ink2">{t('exercises.detail.fewPoints')}</Text>
              )}
            </View>

            <Text variant="heading" accessibilityRole="header">
              {t('exercises.detail.history')}
            </Text>
            {sessions.slice(0, shown).map((s) => (
              <View key={s.workout_id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                <View>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {s.workout_name}
                  </Text>
                  <Text variant="caption" tone="ink2">
                    {dateFmt.format(new Date(s.started_at))}
                  </Text>
                </View>
                {s.sets.map((x, i) => (
                  <View key={i} style={styles.setLine}>
                    <Text variant="label" tone={x.set_type === 'warmup' ? 'ink2' : 'ink'} style={styles.setIndex}>
                      {x.set_type === 'warmup'
                        ? t('workout.setShort.warmup')
                        : String(s.sets.slice(0, i + 1).filter((y) => y.set_type !== 'warmup').length)}
                    </Text>
                    <Text tone={x.set_type === 'warmup' ? 'ink2' : 'ink'}>{setText(x)}</Text>
                  </View>
                ))}
              </View>
            ))}
            {sessions.length > shown ? (
              <Button variant="secondary" label={t('exercises.detail.showMore')} onPress={() => setShown((v) => v + PAGE)} />
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="label" tone="ink2">
        {label}
      </Text>
      <Text variant="bodyStrong" style={styles.factValue}>
        {value}
      </Text>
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
  headerBtn: { minWidth: 80, minHeight: TouchTarget, justifyContent: 'center', paddingHorizontal: Spacing.one },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { flex: 1, textAlign: 'center' },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    gap: Spacing.three,
  },
  gap1: { gap: Spacing.one },
  animation: { width: '100%', aspectRatio: 1, maxHeight: 420 },
  card: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
  factValue: { flexShrink: 1, textAlign: 'right' },
  loader: { marginTop: Spacing.four },
  empty: { alignItems: 'center', gap: Spacing.two, padding: Spacing.four, borderWidth: 1, borderStyle: 'dashed', borderRadius: Radius.lg },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stat: { flexGrow: 1, flexBasis: '45%', borderWidth: 1, borderRadius: Radius.md, padding: 12, gap: 4 },
  statValue: { fontSize: 22 },
  setLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metric: { minHeight: 32, paddingHorizontal: 12, borderRadius: Radius.pill, justifyContent: 'center' },
  setIndex: { width: 24, textAlign: 'center', fontFamily: Fonts.displayBold },
});
