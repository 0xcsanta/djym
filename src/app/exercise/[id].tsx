import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { exerciseFacts, ExerciseGuide } from '@/components/exercise/exercise-guide';
import { ProgressChart, type ChartPoint } from '@/components/exercise/progress-chart';
import { ExerciseMorphoCard } from '@/components/morphology/exercise-morpho-card';
import { MorphoLabel, useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { IconButton, Page } from '@/components/ui/page';
import { TextTabs } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { exerciseName, isLineDrawing, mediaUrls, useLibraryExercise, type Tracking } from '@/lib/exercises';
import { supabase } from '@/lib/supabase';
import { toUnit } from '@/lib/units';
import { estimated1RM, formatNumber } from '@/lib/workout-math';
import type { HistorySet } from '@/lib/workout-store';

type Session = { workout_id: string; workout_name: string; started_at: string; sets: HistorySet[] };

type Tab = 'results' | 'how';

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
  const each = (f: (x: HistorySet) => number | null) => work.map(f).filter((v): v is number => v !== null && v > 0);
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
  const weight = useWeight();
  const marks = useMorphoMarks();
  const router = useRouter();
  const back = useBack('/exercises');
  const exercise = useLibraryExercise(id);
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [chosenTab, setChosenTab] = useState<Tab | null>(null);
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
  const inWeight = metric === 'e1rm' || metric === 'weight' || metric === 'volume';
  const points = inWeight ? series[metric].map((p) => ({ ...p, value: toUnit(p.value, weight.unit) })) : series[metric];

  const fmt = (v: number, d = 1) => formatNumber(Math.round(v * 10 ** d) / 10 ** d, lang);

  const setText = (x: HistorySet) => {
    switch (tracking) {
      case 'weight_reps':
        return `${weight.text(n(x.weight_kg) ?? 0)} × ${n(x.reps) ?? 0}`;
      case 'reps':
        return t('report.reps', { count: n(x.reps) ?? 0 });
      case 'duration':
        return `${n(x.duration_seconds) ?? 0} s`;
      case 'distance_duration': {
        const km = n(x.distance_m);
        const sec = n(x.duration_seconds);
        return [km !== null ? `${fmt(km / 1000, 2)} km` : null, sec !== null ? `${fmt(sec / 60)} min` : null].filter(Boolean).join(', ');
      }
    }
  };

  if (!exercise) {
    return (
      <Page onBack={back}>
        <Text tone="ink2">{t('exercises.detail.notFound')}</Text>
      </Page>
    );
  }

  const name = exerciseName(exercise, lang);
  const media = mediaUrls(exercise);
  const marked = !!exercise.slug && (marks.caution.has(exercise.slug) || marks.recommended.has(exercise.slug));
  const dateFmt = new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  const sessionDate = (iso: string) => {
    const text = dateFmt.format(new Date(iso));
    return text.charAt(0).toUpperCase() + text.slice(1);
  };

  const records: { label: string; value: string }[] = stats
    ? tracking === 'weight_reps'
      ? [
          { label: t('exercises.detail.bestWeight'), value: weight.text(stats.bestWeight) },
          { label: t('exercises.detail.bestSet'), value: stats.bestSet ? setText(stats.bestSet) : '–' },
          { label: t('exercises.detail.bestE1rm'), value: weight.text(stats.bestE1rm, 1) },
        ]
      : tracking === 'reps'
        ? [{ label: t('exercises.detail.maxReps'), value: String(stats.maxReps) }]
        : tracking === 'duration'
          ? [{ label: t('exercises.detail.maxDuration'), value: `${stats.maxDuration} s` }]
          : [{ label: t('exercises.detail.maxDistance'), value: `${fmt(stats.maxDistance, 2)} km` }]
    : [];

  // jamais fait : on montre comment le faire. Déjà fait : où on en est.
  const tab: Tab = chosenTab ?? (sessions?.length ? 'results' : 'how');

  return (
    <Page
      title={name}
      onBack={back}
      right={
        exercise.owner_id ? (
          <IconButton
            icon="create-outline"
            label={t('exercises.detail.edit')}
            onPress={() => router.push({ pathname: '/exercise/edit', params: { id: exercise.id } })}
          />
        ) : undefined
      }>
      <Text tone="ink2">{exerciseFacts(exercise, t)}</Text>
      <TextTabs
        items={[
          { key: 'results', label: t('exercises.detail.records') },
          { key: 'how', label: t('coach.guide.how') },
        ]}
        value={tab}
        onChange={setChosenTab}
      />

      {tab === 'results' && marked ? (
        <Pressable
          onPress={() => setChosenTab('how')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.verdict, { backgroundColor: theme.surface2 }, pressed && { opacity: 0.6 }]}>
          <MorphoLabel slug={exercise.slug} marks={marks} />
          <Text variant="label">{t('morpho.card.why')}</Text>
        </Pressable>
      ) : null}

      {tab === 'how' ? (
        <>
          {media.length ? (
            <View style={styles.media}>
              <ExerciseAnimation urls={media} label={name} style={styles.animation} />
              {isLineDrawing(media[0]) ? (
                <Text variant="caption" tone="ink2">
                  {t('exercise.credit')}
                </Text>
              ) : null}
            </View>
          ) : null}
          <ExerciseMorphoCard slug={exercise.slug} />
          <ExerciseGuide exercise={exercise} />
        </>
      ) : sessions === null && !failed ? (
        <ActivityIndicator color={theme.ink2} style={styles.loader} />
      ) : failed && !sessions ? (
        <Text tone="ink2">{t('exercises.detail.loadError')}</Text>
      ) : !sessions?.length ? (
        <Text tone="ink2">{t('exercises.detail.empty')}</Text>
      ) : (
        <>
          <Rows>
            {records.map((r) => (
              <Row key={r.label} label={r.label} value={r.value} valueTone="ink" />
            ))}
          </Rows>

          <View style={styles.section}>
            <Text variant="heading" accessibilityRole="header">
              {t('exercises.detail.progress')}
            </Text>
            {metrics.length > 1 ? (
              <TextTabs
                items={metrics.map((m) => ({ key: m, label: t(`exercises.detail.metrics.${m}`) }))}
                value={metric}
                onChange={setPicked}
              />
            ) : null}
            {points.length >= 2 ? (
              <ProgressChart points={points} lang={lang} label={t(`exercises.detail.metricTitles.${metric}`, { unit: weight.unit })} />
            ) : (
              <Text tone="ink2">{t('exercises.detail.fewPoints')}</Text>
            )}
          </View>

          <View style={styles.section}>
            <Text variant="heading" accessibilityRole="header" style={styles.historyTitle}>
              {t('exercises.detail.history')}
            </Text>
            {sessions.slice(0, shown).map((s) => (
              <View key={s.workout_id} style={[styles.session, { borderTopColor: theme.line }]}>
                <Text variant="label" tone="ink2">
                  {sessionDate(s.started_at)}
                </Text>
                <Text>
                  {s.sets.map((x, i) => (
                    <Text key={i} tone={x.set_type === 'warmup' ? 'ink2' : 'ink'}>
                      {i ? ', ' : ''}
                      {setText(x)}
                    </Text>
                  ))}
                </Text>
              </View>
            ))}
            {sessions.length > shown ? (
              <Button variant="ghost" label={t('exercises.detail.showMore')} onPress={() => setShown((v) => v + PAGE)} />
            ) : null}
          </View>
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  verdict: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TouchTarget,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
  },
  media: { alignItems: 'center', gap: Spacing.one },
  animation: { width: '80%', aspectRatio: 1, maxHeight: 340 },
  loader: { marginTop: Spacing.four },
  section: { marginTop: Spacing.two, gap: Spacing.two },
  historyTitle: { paddingBottom: Spacing.one },
  session: { borderTopWidth: 1, paddingTop: 10, paddingBottom: 4, gap: 2 },
});
