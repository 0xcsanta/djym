import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { MuscleBars } from '@/components/home/muscle-bars';
import { WeeklyPushRow } from '@/components/profile/weekly-push-row';
import { Bars } from '@/components/ui/bars';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { IconButton } from '@/components/ui/page';
import { StepperNav } from '@/components/ui/stepper-nav';
import { TextTabs } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { addDays, fetchAllWorkouts, formatMinutes, type LoggedWorkout } from '@/lib/feed';
import { usePrefs } from '@/lib/prefs';
import { buildReport, offsetOf, periodAt, trend, type ExerciseChange, type ReportKind } from '@/lib/report';
import { shareCard } from '@/lib/share-card';
import { formatNumber } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

const SHOWN = 5;
/** en dessous de 1 %, on parle de charge stable */
const STABLE = 0.01;

/** Rapport d'une semaine ou d'un mois : totaux, records, progression par exercice et muscles. */
export default function ReportScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const weight = useWeight();
  const router = useRouter();
  const lang = i18n.language;
  const params = useLocalSearchParams<{ kind?: string; offset?: string }>();
  const userId = useAuth().session?.user.id;
  const pending = useWorkout((s) => s.pending.filter((p) => p.userId === userId).length);
  const goal = usePrefs((s) => s.weeklyGoal);
  const library = useExerciseLibrary((s) => s.exercises);
  const minute = useNow(60000);

  const [workouts, setWorkouts] = useState<LoggedWorkout[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState<ReportKind>(params.kind === 'month' ? 'month' : 'week');
  const [offset, setOffset] = useState(params.offset === '-1' ? -1 : 0);
  const [allRecords, setAllRecords] = useState(false);
  const [allChanges, setAllChanges] = useState(false);
  const [sharing, setSharing] = useState(false);

  const receive = useCallback((list: LoggedWorkout[] | null) => {
    setFailed(!list);
    if (list) setWorkouts(list);
  }, []);
  useEffect(() => {
    void useExerciseLibrary.getState().load();
    void fetchAllWorkouts().then(receive);
  }, [receive]);

  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const report = useMemo(() => {
    if (!workouts) return null;
    const now = new Date(minute);
    return {
      ...buildReport(workouts, periodAt(kind, now, offset), {
        now,
        goal,
        trackingOf: (id) => byId.get(id)?.tracking ?? 'weight_reps',
        muscleOf: (id) => byId.get(id)?.primary_muscle,
      }),
      trend: trend(workouts, kind, now, offset, kind === 'week' ? 8 : 6),
    };
  }, [workouts, kind, offset, minute, goal, byId]);

  const go = (nextKind: ReportKind, nextOffset: number) => {
    setKind(nextKind);
    setOffset(nextOffset);
    setAllRecords(false);
    setAllChanges(false);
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
  const oldest = workouts?.length ? new Date(workouts[workouts.length - 1].started_at) : null;
  // séance la plus récente avant la période affichée (liste triée, la plus récente d'abord)
  const latest = workouts?.find((w) => new Date(w.started_at) < period.start);
  const hasOlder = !!oldest && oldest < period.start;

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

  const line = (c: ExerciseChange, value: string, tone: 'okText' | 'record' | 'ink2') => (
    <Row
      key={c.exerciseId}
      label={nameOf(c.exerciseId)}
      hint={setText(c)}
      value={value}
      valueTone={tone}
      trailing={null}
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: c.exerciseId } })}
    />
  );

  const body = () => {
    if (!report) return null;
    const { stats, before, records, changes, muscles, biggest, goalWeeks } = report;
    if (!stats.workouts)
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

    const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b - 1) * 100) : null);
    const delta = (d: number | null, suffix = '') =>
      d === null ? undefined : d === 0 ? t('report.same') : signed(d, `${Math.abs(d)}${suffix}`);
    const totals = [
      {
        label: t('home.stats.workouts'),
        value: String(stats.workouts),
        change: delta(before.workouts ? stats.workouts - before.workouts : null),
      },
      { label: t('home.stats.sets'), value: String(stats.sets), change: delta(pct(stats.sets, before.sets), ' %') },
      { label: t('home.stats.duration'), value: formatMinutes(stats.minutes), change: delta(pct(stats.minutes, before.minutes), ' %') },
    ];
    const byVolume = stats.volume > 0;
    const gap = byVolume ? pct(stats.volume, before.volume) : null;
    const main = gap ? delta(gap, ' %') : undefined;
    const change = (c: ExerciseChange) => c.value / (c.before ?? c.value) - 1;
    const goalText =
      kind === 'week'
        ? t(stats.workouts >= goal ? 'report.goalDone' : 'report.goalNot', { done: stats.workouts, goal })
        : goalWeeks.total
          ? t('report.goalWeeks', { count: goalWeeks.total, reached: goalWeeks.reached, goal })
          : null;

    return (
      <>
        <View>
          <Text variant="hero" accessibilityRole="header">
            {byVolume ? weight.short(stats.volume) : t('progress.workouts', { count: stats.workouts })}
          </Text>
          <Text tone="ink2">
            {byVolume ? t('report.lifted') : ''}
            {main ? `, ${main} ${t(`report.${kind}.${report.current ? 'vsSoFar' : 'vs'}`)}` : ''}
          </Text>
        </View>

        <Bars
          values={report.trend.map((p) => (byVolume ? p.stats.volume : p.stats.workouts))}
          labels={report.trend.map(
            (p) => `${date(p.start, { day: 'numeric', month: 'long' })}, ${byVolume ? weight.short(p.stats.volume) : p.stats.workouts}`,
          )}
          from={date(report.trend[0].start, kind === 'month' ? { month: 'short' } : { day: 'numeric', month: 'short' })}
          to={date(period.start, kind === 'month' ? { month: 'short' } : { day: 'numeric', month: 'short' })}
          selected={report.trend.length - 1}
          onSelect={(i) => go(kind, offset - (report.trend.length - 1 - i))}
          label={t(byVolume ? `report.${kind}.trendVolume` : `report.${kind}.trendWorkouts`)}
        />

        <Rows>
          {totals.map((s) => (
            <Row key={s.label} label={s.label} hint={s.change} value={s.value} valueTone="ink" />
          ))}
          {biggest && stats.workouts > 1 ? (
            <Row
              label={t('report.biggest')}
              hint={date(new Date(biggest.workout.started_at), { weekday: 'long', day: 'numeric', month: 'long' })}
              value={weight.short(biggest.volume)}
              valueTone="ink"
              onPress={() => router.push({ pathname: '/workout-log/[id]', params: { id: biggest.workout.id } })}
            />
          ) : null}
        </Rows>
        {goalText ? <Text tone="ink2">{goalText}</Text> : null}

        {records.length ? (
          <Rows title={t('report.recordsCount', { count: records.length })}>
            {(allRecords ? records : records.slice(0, SHOWN)).map((r) => line(r, gainText(r), 'record'))}
            {records.length > SHOWN && !allRecords ? (
              <Row
                label={t('report.showAll', { count: records.length })}
                tone="accentText"
                trailing={null}
                onPress={() => setAllRecords(true)}
              />
            ) : null}
          </Rows>
        ) : (
          <Text tone="ink2">{t(report.hasHistory ? `report.${kind}.noRecord` : 'report.noHistory')}</Text>
        )}

        {changes.length ? (
          <Rows title={t(`report.${kind}.changesHint`)}>
            {(allChanges ? changes : changes.slice(0, SHOWN)).map((c) => {
              const d = change(c);
              const stable = Math.abs(d) < STABLE;
              return line(
                c,
                stable ? t('report.stable') : signed(d, `${fmt(Math.max(1, Math.abs(d) * 100), 0)} %`),
                !stable && d > 0 ? 'okText' : 'ink2',
              );
            })}
            {changes.length > SHOWN && !allChanges ? (
              <Row
                label={t('report.showAll', { count: changes.length })}
                tone="accentText"
                trailing={null}
                onPress={() => setAllChanges(true)}
              />
            ) : null}
          </Rows>
        ) : null}

        {muscles.length ? (
          <View style={styles.muscles}>
            <Text variant="label" tone="ink2" accessibilityRole="header">
              {t('report.muscles')}
            </Text>
            <MuscleBars muscles={before.workouts ? muscles : muscles.map(({ muscle, sets }) => ({ muscle, sets }))} />
          </View>
        ) : null}
      </>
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
      {pending ? <Text tone="ink2">{t('home.pending', { count: pending })}</Text> : null}
      {report ? (
        <>
          {body()}
          {kind === 'week' ? <WeeklyPushRow userId={userId} /> : null}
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
  empty: { gap: Spacing.two },
  muscles: { gap: Spacing.two, marginTop: Spacing.two },
});
