import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ReportRow } from '@/components/today/rows';
import { Bars } from '@/components/ui/bars';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { TextTabs } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing, TouchTarget } from '@/constants/theme';
import { useAgo } from '@/hooks/use-ago';
import { useNow } from '@/hooks/use-now';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useTheme } from '@/hooks/use-theme';
import { FEED_WEEKS, useWorkoutFeed } from '@/hooks/use-workout-feed';
import { useAuth } from '@/lib/auth-context';
import { fetchLatestWeight } from '@/lib/body';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { formatMinutes, weeklyStats } from '@/lib/feed';
import { recovery } from '@/lib/muscle-load';
import { fetchProfileStats, type ProfileStats } from '@/lib/profile';
import { recentRecords } from '@/lib/records';
import { formatNumber } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

const METRICS = ['volume', 'workouts', 'minutes'] as const;
type Metric = (typeof METRICS)[number];
const RECORDS = 4;

/** Progrès : est-ce que j'avance ? Un chiffre, huit semaines, puis le détail à un geste. */
export default function ProgressScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const theme = useTheme();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const now = useNow(60000);
  const ago = useAgo(now);
  const { period, failed, reload, refreshing, refresh } = useWorkoutFeed(userId);
  const loads = useRecentLoads(userId);
  const library = useExerciseLibrary((s) => s.exercises);
  const history = useWorkout((s) => s.history);
  const [metric, setMetric] = useState<Metric>('volume');
  const [week, setWeek] = useState(FEED_WEEKS - 1);
  const [weight, setWeight] = useState<number | null>(null);
  const [totals, setTotals] = useState<ProfileStats | null>(null);

  useFocusEffect(
    useCallback(() => {
      void fetchLatestWeight().then(setWeight);
      void fetchProfileStats().then((s) => s && setTotals(s));
    }, []),
  );
  useEffect(() => {
    if (!period?.length) return;
    void useWorkout.getState().loadHistory([...new Set(period.flatMap((w) => w.workout_exercises.map((e) => e.exercise_id)))]);
  }, [period]);

  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const weeks = useMemo(() => weeklyStats(period ?? [], new Date(now), FEED_WEEKS), [period, now]);
  const records = useMemo(() => recentRecords(period ?? [], history).slice(0, RECORDS), [period, history]);
  const tired = useMemo(() => recovery(loads, library).filter((r) => r.readyAt > now), [loads, library, now]);

  const text = (m: Metric, v: number) => {
    if (m === 'workouts') return t('progress.workouts', { count: v });
    if (m === 'minutes') return formatMinutes(v);
    return v >= 10000 ? `${formatNumber(v / 1000, lang, 1)} t` : `${formatNumber(Math.round(v), lang)} kg`;
  };
  const shortDate = (d: Date) => new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(d);
  const current = week === FEED_WEEKS - 1;
  const when = current ? t('progress.thisWeek') : t('progress.weekOf', { date: shortDate(weeks[week].start) });
  const nothing = period !== null && !period.length && totals?.workouts === 0;

  return (
    <Page title={t('progress.title')} refreshing={refreshing} onRefresh={refresh}>
      {!period ? (
        failed ? (
          <View style={styles.state}>
            <Text tone="ink2">{t('home.loadError')}</Text>
            <Button variant="secondary" label={t('home.retry')} onPress={reload} />
          </View>
        ) : (
          <ActivityIndicator color={theme.ink2} style={styles.loader} />
        )
      ) : nothing ? (
        <Text tone="ink2">{t('progress.empty')}</Text>
      ) : (
        <View>
          <View style={styles.hero} accessibilityLiveRegion="polite">
            <Text variant="hero" style={styles.value}>
              {text(metric, weeks[week].stats[metric])}
            </Text>
            <Text tone="ink2">{metric === 'volume' ? t('progress.lifted', { when }) : when}</Text>
          </View>
          <Bars
            values={weeks.map((w) => w.stats[metric])}
            labels={weeks.map((w) => `${shortDate(w.start)} : ${text(metric, w.stats[metric])}`)}
            from={shortDate(weeks[0].start)}
            to={t('progress.thisWeek')}
            selected={week}
            onSelect={setWeek}
            label={t('home.weekChartLabel', { metric: t(`home.weekMetrics.${metric}`) })}
          />
          <TextTabs items={METRICS.map((m) => ({ key: m, label: t(`home.weekMetrics.${m}`) }))} value={metric} onChange={setMetric} />
        </View>
      )}

      <Rows>
        {period?.length ? <ReportRow workouts={period} /> : null}
        <Row
          label={t('progress.muscles')}
          value={
            !loads.length
              ? undefined
              : tired.length
                ? t('progress.tired', { count: tired.length, zone: t(`coach.zones.${tired[0].zone}`) })
                : t('progress.ready')
          }
          onPress={() => router.push('/muscles')}
        />
        <Row label={t('body.title')} value={weight ? `${formatNumber(weight, lang, 1)} kg` : undefined} onPress={() => router.push('/body')} />
        <Row
          label={t('progress.history')}
          value={totals ? t('progress.workouts', { count: totals.workouts }) : undefined}
          onPress={() => router.push('/history')}
        />
      </Rows>

      {records.length ? (
        <View style={styles.records}>
          <Text variant="heading" accessibilityRole="header">
            {t('progress.records')}
          </Text>
          {records.map((r) => {
            const ex = byId.get(r.exerciseId);
            return (
              <Pressable
                key={r.exerciseId}
                onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: r.exerciseId } })}
                accessibilityRole="button"
                style={({ pressed }) => [styles.record, pressed && { opacity: 0.6 }]}>
                <View style={styles.flex}>
                  <Text numberOfLines={2}>{ex ? exerciseName(ex, lang) : t('routines.unknownExercise')}</Text>
                  <Text variant="caption" tone="ink2">
                    {ago(r.at)}
                  </Text>
                </View>
                <Text tone="record" style={styles.recordValue}>
                  {formatNumber(r.set.weight_kg ?? 0, lang)} kg × {r.set.reps}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  state: { gap: Spacing.three },
  loader: { marginVertical: Spacing.five },
  hero: { paddingBottom: Spacing.three },
  value: { fontSize: 40, lineHeight: 46 },
  records: { gap: Spacing.one, marginTop: Spacing.two },
  record: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: TouchTarget + 6 },
  recordValue: { fontFamily: Fonts.semibold },
});
