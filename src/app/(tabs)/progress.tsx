import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProfileButton } from '@/components/profile/profile-button';
import { BalanceScale } from '@/components/progress/balance-scale';
import { BodySection } from '@/components/progress/body-section';
import { ActivityGrid, Figures, Section, TrendRow, WideTile, WideTiles } from '@/components/progress/insights';
import { WeekGoal } from '@/components/progress/week-goal';
import { Bars } from '@/components/ui/bars';
import { Button } from '@/components/ui/button';
import { GymArt } from '@/components/ui/gym-art';
import { PressScale, useCountUp } from '@/components/ui/motion';
import { Page } from '@/components/ui/page';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing, TouchTarget } from '@/constants/theme';
import { useAgo } from '@/hooks/use-ago';
import { useNow } from '@/hooks/use-now';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { FEED_WEEKS, useWorkoutFeed } from '@/hooks/use-workout-feed';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { fetchLatestWeight } from '@/lib/body';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { formatMinutes, weeklyStats, workoutMinutes } from '@/lib/feed';
import { recovery } from '@/lib/muscle-load';
import { fetchProfileStats, type ProfileStats } from '@/lib/profile';
import { activity, strengthTrends, weekStreak } from '@/lib/progress-stats';
import { recentRecords } from '@/lib/records';
import { freshReport } from '@/lib/report';
import { useWorkout } from '@/lib/workout-store';

const METRICS = ['volume', 'sets', 'workouts', 'minutes'] as const;
type Metric = (typeof METRICS)[number];
const RECORDS = 5;
const TRENDS = 5;

/** Progrès : le corps qui s'allume, puis les chiffres, du plus proche (cette semaine) au plus long (les records). La barre de la semaine ferme la page. */
export default function ProgressScreen() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const theme = useTheme();
  const weightText = useWeight();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const female = useUserAccount(userId)?.sex === 'female';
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
      void fetchLatestWeight(userId).then(setWeight);
      void fetchProfileStats().then((s) => s && setTotals(s));
    }, [userId]),
  );
  useEffect(() => {
    if (!period?.length) return;
    void useWorkout.getState().loadHistory([...new Set(period.flatMap((w) => w.workout_exercises.map((e) => e.exercise_id)))]);
  }, [period]);

  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const name = (id: string) => {
    const ex = byId.get(id);
    return ex ? exerciseName(ex, lang) : t('routines.unknownExercise');
  };
  const weeks = useMemo(() => weeklyStats(period ?? [], new Date(now), FEED_WEEKS), [period, now]);
  const days = useMemo(() => activity(period ?? [], new Date(now), FEED_WEEKS), [period, now]);
  const trends = useMemo(() => strengthTrends(period ?? [], TRENDS), [period]);
  const records = useMemo(() => recentRecords(period ?? [], history).slice(0, RECORDS), [period, history]);
  const tired = useMemo(() => recovery(loads, library).filter((r) => r.readyAt > now), [loads, library, now]);

  const text = (m: Metric, v: number) => {
    if (m === 'workouts') return t('progress.workouts', { count: Math.round(v) });
    if (m === 'sets') return t('today.sets', { count: Math.round(v) });
    if (m === 'minutes') return formatMinutes(v);
    return weightText.short(v);
  };
  const shortDate = (d: Date) => new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(d);
  const current = week === FEED_WEEKS - 1;
  const when = current ? t('progress.thisWeek') : t('progress.weekOf', { date: shortDate(weeks[week].start) });
  const shown = useCountUp(weeks[week].stats[metric]);
  const nothing = period !== null && !period.length && totals?.workouts === 0;
  const streak = weekStreak(weeks);
  const average = period?.length ? period.reduce((a, w) => a + workoutMinutes(w), 0) / period.length : 0;
  const fresh = period ? freshReport(period) : null;

  return (
    <Page title={t('progress.title')} right={<ProfileButton />} refreshing={refreshing} onRefresh={refresh}>
      <BodySection loads={loads} library={library} female={female} now={now} />

      <WideTiles>
        <WideTile
          art="recovery"
          label={t('progress.muscles')}
          hint={
            !loads.length
              ? undefined
              : tired.length
                ? t('progress.tired', { count: tired.length, zone: t(`coach.zones.${tired[0].zone}`) })
                : t('progress.ready')
          }
          onPress={() => router.push('/muscles')}
        />
        <WideTile
          art="report"
          label={t('report.entry')}
          hint={t(fresh ? 'today.reportReady' : 'report.entryHint')}
          hintTone={fresh ? 'accentText' : 'ink2'}
          onPress={() => router.push(fresh ? `/report?kind=${fresh}&offset=-1` : '/report')}
        />
        <WideTile
          art="scale"
          label={t('body.title')}
          hint={weight ? weightText.text(weight, 1) : undefined}
          onPress={() => router.push('/body')}
        />
        <WideTile
          art="history"
          label={t('progress.history')}
          hint={totals ? t('progress.workouts', { count: totals.workouts }) : undefined}
          onPress={() => router.push('/history')}
        />
      </WideTiles>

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
        <>
          <Section title={t('progress.weeks')}>
            <View>
              <View style={styles.hero} accessibilityLiveRegion="polite">
                <Text variant="hero" style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
                  {text(metric, shown)}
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
            </View>
            <Segmented items={METRICS.map((m) => ({ key: m, label: t(`home.weekMetrics.${m}`) }))} value={metric} onChange={setMetric} />
          </Section>

          <Section title={t('progress.regular.title')}>
            <Figures
              items={[
                {
                  art: 'streak',
                  value: streak >= FEED_WEEKS ? `${streak}+` : String(streak),
                  label: t('progress.regular.streak', { count: streak }),
                },
                { art: 'time', value: formatMinutes(average), label: t('progress.regular.average') },
                ...(totals ? [{ art: 'volume' as const, value: weightText.short(totals.volumeKg), label: t('progress.regular.total') }] : []),
              ]}
            />
            <ActivityGrid weeks={days} lang={lang} />
          </Section>

          {loads.length ? (
            <Section title={t('progress.balance.title')} hint={t('progress.balance.hint')}>
              <BalanceScale loads={loads} library={library} lang={lang} />
            </Section>
          ) : null}

          {trends.length ? (
            <Section title={t('progress.strength.title')} hint={t('progress.strength.hint')}>
              <View>
                {trends.map((r) => (
                  <TrendRow
                    key={r.exerciseId}
                    trend={r}
                    name={name(r.exerciseId)}
                    onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: r.exerciseId } })}
                  />
                ))}
              </View>
            </Section>
          ) : null}

          {records.length ? (
            <Section title={t('progress.records')}>
              <View>
                {records.map((r) => (
                  <PressScale
                    key={r.exerciseId}
                    onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: r.exerciseId } })}
                    accessibilityRole="button"
                    style={styles.record}>
                    <GymArt name="trophy" size={34} />
                    <View style={styles.flex}>
                      <Text numberOfLines={2}>{name(r.exerciseId)}</Text>
                      <Text variant="caption" tone="ink2">
                        {ago(r.at)}
                      </Text>
                    </View>
                    <Text tone="record" style={styles.recordValue}>
                      {weightText.text(r.set.weight_kg ?? 0)} × {r.set.reps}
                    </Text>
                  </PressScale>
                ))}
              </View>
            </Section>
          ) : null}
        </>
      )}

      {period ? <WeekGoal workouts={period} userId={userId} now={now} /> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  state: { gap: Spacing.three },
  loader: { marginVertical: Spacing.five },
  hero: { paddingBottom: Spacing.three },
  value: { fontSize: 40, lineHeight: 46 },
  record: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TouchTarget + 12 },
  recordValue: { fontFamily: Fonts.semibold },
});
