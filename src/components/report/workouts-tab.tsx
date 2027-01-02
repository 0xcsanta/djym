import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Section } from '@/components/progress/insights';
import { Stats, type Stat } from '@/components/report/parts';
import { TrainingCalendar } from '@/components/report/training-calendar';
import { Bars } from '@/components/ui/bars';
import { Row, Rows } from '@/components/ui/list';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { useWeight } from '@/hooks/use-weight';
import { formatMinutes, workoutMinutes, workoutVolume, type LoggedWorkout, type WeekStats } from '@/lib/feed';
import type { Report } from '@/lib/report';
import { calendarOf, usualHour, type Details } from '@/lib/report-details';
import { formatNumber, formatRest } from '@/lib/workout-math';

const METRICS = ['volume', 'sets', 'workouts', 'minutes'] as const;
type Metric = (typeof METRICS)[number];
const SHOWN = 5;

type Props = {
  report: Report;
  trend: { start: Date; stats: WeekStats }[];
  list: LoggedWorkout[];
  details: Details;
  before: Details;
  goal: number;
  now: Date;
  /** ouvre une autre période, en reculant de `back` */
  onPeriod: (back: number) => void;
};

const signed = (v: number, text: string) => `${v > 0 ? '+' : '−'}${text}`;

/** Combien, quand et combien de temps. */
export function WorkoutsTab({ report, trend, list, details, before, goal, now, onPeriod }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const router = useRouter();
  const weight = useWeight();
  const { stats, biggest, goalWeeks, period } = report;
  const { kind } = period;
  const [metric, setMetric] = useState<Metric>(stats.volume > 0 ? 'volume' : 'workouts');
  const [all, setAll] = useState(false);

  const text = (m: Metric, v: number) =>
    m === 'workouts' ? t('progress.workouts', { count: v }) : m === 'sets' ? t('today.sets', { count: v }) : m === 'minutes' ? formatMinutes(v) : weight.short(v);
  const pct = (a: number, b: number) => {
    if (b <= 0) return undefined;
    const d = Math.round((a / b - 1) * 100);
    return d ? signed(d, `${Math.abs(d)} %`) : t('report.same');
  };
  const date = (d: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, options).format(d);
  const short: Intl.DateTimeFormatOptions = kind === 'month' ? { month: 'short' } : { day: 'numeric', month: 'short' };
  const open = (w: LoggedWorkout) => router.push({ pathname: '/workout-log/[id]', params: { id: w.id } });

  const change = pct(stats[metric], report.before[metric]);
  const lifted = metric === 'volume' ? t('report.lifted') : '';
  const compared = change === t('report.same') ? (lifted ? change.charAt(0).toLowerCase() + change.slice(1) : change) : change ? `${change} ${t(`report.${kind}.${report.current ? 'vsSoFar' : 'vs'}`)}` : '';
  const goalText =
    kind === 'week'
      ? t(stats.workouts >= goal ? 'report.goalDone' : 'report.goalNot', { done: stats.workouts, goal })
      : goalWeeks.total
        ? t('report.goalWeeks', { count: goalWeeks.total, reached: goalWeeks.reached, goal })
        : null;

  const items: Stat[] = [
    { art: 'time', value: formatMinutes(details.average), label: t('report.stats.average'), change: pct(details.average, before.average) },
    { art: 'exercises', value: formatNumber(details.reps, lang), label: t('report.stats.reps'), change: pct(details.reps, before.reps) },
  ];
  if (details.gap)
    items.push({
      art: 'recovery',
      value: formatRest(details.gap),
      label: t('report.stats.gap'),
      change: before.gap ? t('report.stats.before', { value: formatRest(before.gap) }) : undefined,
    });
  if (details.kcal) items.push({ art: 'streak', value: formatNumber(details.kcal, lang), label: t('report.stats.kcal'), change: t('report.stats.estimate') });
  items.push({
    art: 'programs',
    value: String(details.exercises),
    label: t('report.stats.exercises', { count: details.exercises }),
    change: report.firstTimes ? t('report.stats.new', { count: report.firstTimes }) : undefined,
  });
  if (details.meters)
    items.push({ art: 'warmup', value: `${formatNumber(details.meters / 1000, lang, 2)} km`, label: t('report.stats.distance'), change: pct(details.meters, before.meters) });

  const hour = usualHour(list);
  const hourText = hour === null ? undefined : t('report.days.hour', { hour: date(new Date(2026, 0, 1, hour), { hour: 'numeric' }) });

  return (
    <>
      <View>
        <Text variant="hero" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
          {text(metric, stats[metric])}
        </Text>
        <Text tone="ink2">{[lifted, compared].filter(Boolean).join(', ')}</Text>
      </View>
      <Bars
        values={trend.map((p) => p.stats[metric])}
        labels={trend.map((p) => `${date(p.start, { day: 'numeric', month: 'long' })}, ${text(metric, p.stats[metric])}`)}
        from={date(trend[0].start, short)}
        to={date(period.start, short)}
        selected={trend.length - 1}
        onSelect={(i) => onPeriod(trend.length - 1 - i)}
        label={t(`report.${kind}.trend`, { metric: t(`home.weekMetrics.${metric}`) })}
      />
      <Segmented items={METRICS.map((m) => ({ key: m, label: t(`home.weekMetrics.${m}`) }))} value={metric} onChange={setMetric} />

      <Section title={t('report.stats.title')} hint={before.reps ? t(`report.${kind}.stats`) : undefined}>
        <Stats items={items} />
      </Section>

      <Section title={t('report.days.title')} hint={[goalText, hourText].filter(Boolean).join(' ')}>
        <TrainingCalendar weeks={calendarOf(list, period, now)} lang={lang} onOpen={open} />
      </Section>

      <Section title={t('report.sessions')}>
        <View style={styles.list}>
          <Rows>
            {(all ? list : list.slice(0, SHOWN)).map((w) => (
              <Row
                key={w.id}
                label={w.name}
                hint={[
                  date(new Date(w.started_at), { weekday: 'short', day: 'numeric', month: 'short' }),
                  formatMinutes(workoutMinutes(w)),
                  biggest?.workout.id === w.id && list.length > 1 ? t('report.biggest') : null,
                ]
                  .filter(Boolean)
                  .join(', ')}
                value={workoutVolume(w) ? weight.short(workoutVolume(w)) : undefined}
                valueTone="ink"
                onPress={() => open(w)}
              />
            ))}
            {list.length > SHOWN && !all ? (
              <Row label={t('report.showAll', { count: list.length })} tone="accentText" trailing={null} onPress={() => setAll(true)} />
            ) : null}
          </Rows>
        </View>
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  // le groupe de lignes a déjà sa marge
  list: { marginTop: -8 },
});
