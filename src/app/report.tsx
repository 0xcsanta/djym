import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { WeeklyPushRow } from '@/components/profile/weekly-push-row';
import { MusclesTab } from '@/components/report/muscles-tab';
import { NutritionTab } from '@/components/report/nutrition-tab';
import { StrengthTab } from '@/components/report/strength-tab';
import { WorkoutsTab } from '@/components/report/workouts-tab';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/page';
import { Segmented } from '@/components/ui/segmented';
import { StepperNav } from '@/components/ui/stepper-nav';
import { TextTabs } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { fetchMeasurements, type Measurement } from '@/lib/body';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { addDays, fetchAllWorkouts, formatMinutes, type LoggedWorkout } from '@/lib/feed';
import { usePrefs } from '@/lib/prefs';
import { between, buildReport, offsetOf, periodAt, previous, trend, type ExerciseChange, type ReportKind } from '@/lib/report';
import { daysOf, detailsOf, strengthRatio } from '@/lib/report-details';
import { fetchFirstFoodDay } from '@/lib/report-health';
import { shareCard } from '@/lib/share-card';
import { formatNumber } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

const TABS = ['workouts', 'muscles', 'strength', 'food'] as const;
type Tab = (typeof TABS)[number];

/** Rapport d'une semaine ou d'un mois, en quatre vues : les séances, les muscles, la force et la nutrition. */
export default function ReportScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const weight = useWeight();
  const lang = i18n.language;
  const params = useLocalSearchParams<{ kind?: string; offset?: string }>();
  const userId = useAuth().session?.user.id;
  const pending = useWorkout((s) => s.pending.filter((p) => p.userId === userId).length);
  const female = useUserAccount(userId)?.sex === 'female';
  const goal = usePrefs((s) => s.weeklyGoal);
  const library = useExerciseLibrary((s) => s.exercises);
  const minute = useNow(60000);

  const [workouts, setWorkouts] = useState<LoggedWorkout[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState<ReportKind>(params.kind === 'month' ? 'month' : 'week');
  const [offset, setOffset] = useState(params.offset === '-1' ? -1 : 0);
  const [tab, setTab] = useState<Tab>('workouts');
  const [measurements, setMeasurements] = useState<Measurement[] | null | undefined>(undefined);
  const [firstFood, setFirstFood] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  const receive = useCallback((list: LoggedWorkout[] | null) => {
    setFailed(!list);
    if (list) setWorkouts(list);
  }, []);
  const readBody = useCallback(() => {
    void fetchMeasurements().then(setMeasurements);
  }, []);
  useEffect(() => {
    void useExerciseLibrary.getState().load();
    void fetchAllWorkouts().then(receive);
    readBody();
    void fetchFirstFoodDay().then(setFirstFood);
  }, [receive, readBody]);

  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const report = useMemo(() => {
    if (!workouts) return null;
    const now = new Date(minute);
    const period = periodAt(kind, now, offset);
    const prev = previous(period, now);
    const list = between(workouts, period.start, period.end);
    return {
      list,
      prevList: between(workouts, prev.start, prev.end),
      details: detailsOf(list, measurements ?? null),
      ...buildReport(workouts, period, {
        now,
        goal,
        trackingOf: (id) => byId.get(id)?.tracking ?? 'weight_reps',
        muscleOf: (id) => byId.get(id)?.primary_muscle,
      }),
      trend: trend(workouts, kind, now, offset, kind === 'week' ? 8 : 6),
    };
  }, [workouts, measurements, kind, offset, minute, goal, byId]);

  const go = (nextKind: ReportKind, nextOffset: number) => {
    setKind(nextKind);
    setOffset(nextOffset);
  };

  const fmt = (v: number, d = 1) => formatNumber(v, lang, d);
  const date = (d: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, options).format(d);
  const nameOf = (id: string) => {
    const e = byId.get(id);
    return e ? exerciseName(e, lang) : t('report.unknownExercise');
  };
  const signed = (v: number, text: string) => `${v > 0 ? '+' : '−'}${text}`;

  const now = new Date(minute);
  const period = periodAt(kind, now, offset);
  const lastDay = addDays(period.end, -1);
  const thisYear = period.start.getFullYear() === now.getFullYear() && lastDay.getFullYear() === now.getFullYear();
  const label =
    kind === 'month'
      ? date(period.start, { month: 'long', year: 'numeric' })
      : `${date(period.start, { day: 'numeric', month: 'short' })} – ${date(lastDay, { day: 'numeric', month: 'short', ...(thisYear ? {} : { year: 'numeric' }) })}`;
  const relative = offset === 0 ? t(`report.${kind}.current`) : offset === -1 ? t(`report.${kind}.last`) : null;
  // premier jour noté, tout confondu : on peut remonter jusque-là
  const firsts = [
    workouts?.length ? new Date(workouts[workouts.length - 1].started_at).getTime() : Infinity,
    measurements?.length ? new Date(`${measurements[measurements.length - 1].measured_on}T12:00:00`).getTime() : Infinity,
    firstFood ? new Date(`${firstFood}T12:00:00`).getTime() : Infinity,
  ];
  // séance la plus récente avant la période affichée (liste triée, la plus récente d'abord)
  const latest = workouts?.find((w) => new Date(w.started_at) < period.start);
  const hasOlder = Math.min(...firsts) < period.start.getTime();

  /** « 80 kg × 8 », « 15 reps », « 1 min 30 »… */
  const setText = ({ measure, set }: ExerciseChange) => {
    if (measure === 'e1rm') return `${weight.text(set.weight_kg ?? 0)} × ${set.reps ?? 0}`;
    if (measure === 'reps') return t('report.reps', { count: set.reps ?? 0 });
    if (measure === 'seconds') return seconds(set.duration_seconds ?? 0);
    return `${fmt((set.distance_m ?? 0) / 1000, 2)} km`;
  };
  const gainText = ({ measure, value, before }: ExerciseChange) => {
    if (!before) return t('report.firstLoad');
    const d = value - before;
    if (measure === 'e1rm') return signed(d, weight.text(Math.max(0.1, Math.abs(d)), 1));
    if (measure === 'reps') return signed(d, t('report.reps', { count: Math.abs(d) }));
    if (measure === 'seconds') return signed(d, seconds(Math.abs(d)));
    return signed(d, `${fmt(Math.max(0.01, Math.abs(d) / 1000), 2)} km`);
  };

  const share = async () => {
    if (!report) return;
    setSharing(true);
    const title = t(`report.${kind}.shareTitle`);
    await shareCard(
      {
        title,
        caption: t('report.title'),
        date: label,
        stats: [
          { value: String(report.stats.workouts), label: t('home.stats.workouts') },
          { value: weight.short(report.stats.volume), label: t('home.stats.volume') },
          { value: formatMinutes(report.stats.minutes), label: t('home.stats.duration') },
          { value: String(report.records.length), label: t('workout.records') },
        ],
        records: report.records.map((r) => `${nameOf(r.exerciseId)}, ${setText(r)}`),
        recordsTitle: t('report.records'),
        footer: t('summary.footer'),
        colors: { bg: theme.bg, primary: theme.primary, ink: theme.ink, ink2: theme.ink2, tile: theme.surface },
      },
      t('report.shareText', { title, date: label, count: report.stats.workouts, volume: weight.short(report.stats.volume) }),
    );
    setSharing(false);
  };

  const body = () => {
    if (!report || !workouts) return null;
    if (tab === 'food') return <NutritionTab userId={userId} period={period} list={report.list} measurements={measurements} onRetry={readBody} now={now} />;
    const { list, prevList, details } = report;
    if (!list.length)
      return (
        <View style={styles.empty}>
          <Text variant="title">{t(`report.${kind}.${report.current ? 'emptyCurrent' : 'empty'}`)}</Text>
          <Text tone="ink2">{t(report.current ? 'report.emptyHint' : 'report.emptyPastHint')}</Text>
          {latest ? (
            <Button
              variant="secondary"
              label={t('report.seeLast')}
              onPress={() => go(kind, offsetOf(kind, now, new Date(latest.started_at)))}
            />
          ) : null}
        </View>
      );
    if (tab === 'muscles')
      return (
        <MusclesTab
          kind={kind}
          list={list}
          before={prevList}
          weeks={Math.max(1, daysOf(period, now).length / 7)}
          library={library}
          female={female}
        />
      );
    if (tab === 'strength')
      return (
        <StrengthTab
          report={report}
          details={details}
          ratio={strengthRatio(list, measurements ?? null)}
          nameOf={nameOf}
          setText={setText}
          gainText={gainText}
        />
      );
    return (
      <WorkoutsTab
        report={report}
        trend={report.trend}
        list={list}
        details={details}
        before={detailsOf(prevList, measurements ?? null)}
        goal={goal}
        now={now}
        onPeriod={(back) => go(kind, offset - back)}
      />
    );
  };

  return (
    <CoachScreen
      title={t('report.title')}
      fallback="/progress"
      right={
        report?.stats.workouts ? (
          <IconButton icon="share-outline" size={24} label={t('report.share')} disabled={sharing} onPress={share} />
        ) : undefined
      }>
      <TextTabs
        items={(['week', 'month'] as const).map((k) => ({ key: k, label: t(`report.${k}.name`) }))}
        value={kind}
        onChange={(k) => go(k, k === kind ? offset : 0)}
      />
      <StepperNav
        title={relative ?? label}
        hint={relative ? label : undefined}
        previous={{ label: t(`report.${kind}.previous`), disabled: !hasOlder, onPress: () => go(kind, offset - 1) }}
        next={{ label: t(`report.${kind}.next`), disabled: offset >= 0, onPress: () => go(kind, offset + 1) }}
      />
      <Segmented items={TABS.map((k) => ({ key: k, label: t(`report.tabs.${k}`) }))} value={tab} onChange={setTab} />
      {pending ? <Text tone="ink2">{t('home.pending', { count: pending })}</Text> : null}
      {report ? (
        <>
          <View key={`${tab} ${kind} ${offset}`} style={styles.body}>
            {body()}
          </View>
          {kind === 'week' && tab === 'workouts' ? <WeeklyPushRow userId={userId} /> : null}
        </>
      ) : failed ? (
        <>
          <Text tone="ink2">{t('home.loadError')}</Text>
          <Button
            variant="secondary"
            label={t('home.retry')}
            onPress={() => {
              setFailed(false);
              void fetchAllWorkouts().then(receive);
            }}
          />
        </>
      ) : (
        <ActivityIndicator color={theme.ink2} style={styles.loader} />
      )}
    </CoachScreen>
  );
}

/** « 45 s », « 1 min 30 », « 20 min ». */
function seconds(s: number): string {
  if (s < 60) return `${s} s`;
  const rest = s % 60;
  return rest ? `${Math.floor(s / 60)} min ${String(rest).padStart(2, '0')}` : `${s / 60} min`;
}

const styles = StyleSheet.create({
  loader: { marginTop: Spacing.five },
  body: { gap: Spacing.three },
  empty: { gap: Spacing.two },
});
