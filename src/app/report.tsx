import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { CoachScreen } from '@/components/coach/coach-screen';
import { AreaChart } from '@/components/home/area-chart';
import { MuscleBars } from '@/components/home/muscle-bars';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing, TouchTarget } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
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
  const kg = (v: number) => (v >= 10000 ? `${fmt(v / 1000)} t` : `${fmt(v, 0)} kg`);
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
    if (measure === 'e1rm') return `${fmt(set.weight_kg ?? 0, 2)} kg × ${set.reps ?? 0}`;
    if (measure === 'reps') return t('report.reps', { count: set.reps ?? 0 });
    if (measure === 'seconds') return seconds(set.duration_seconds ?? 0);
    return `${fmt((set.distance_m ?? 0) / 1000, 2)} km`;
  };
  const gainText = ({ measure, value, before }: ExerciseChange) => {
    if (!before) return t('report.firstLoad');
    const d = value - before;
    if (measure === 'e1rm') return signed(d, `${fmt(Math.max(0.1, Math.abs(d)))} kg`);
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
          { value: kg(report.stats.volume), label: t('home.stats.volume') },
          { value: formatMinutes(report.stats.minutes), label: t('home.stats.duration') },
          { value: String(report.records.length), label: t('workout.records') },
        ],
        records: report.records.map((r) => `${nameOf(r.exerciseId)} · ${setText(r)}`),
        recordsTitle: t('report.records'),
        footer: t('summary.footer'),
        colors: { bg: theme.bg, primary: theme.primary, ink: theme.ink, ink2: theme.ink2, tile: theme.surface },
      },
      t('report.shareText', { title, date: label, count: report.stats.workouts, volume: kg(report.stats.volume) }),
    );
    setSharing(false);
  };

  const line = (c: ExerciseChange, value: string, tone: 'okText' | 'ink2') => (
    <Pressable
      key={c.exerciseId}
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: c.exerciseId } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.line, { borderTopColor: theme.line, opacity: pressed ? 0.6 : 1 }]}>
      <View style={styles.flex}>
        <Text variant="bodyStrong">{nameOf(c.exerciseId)}</Text>
        <Text variant="caption" tone="ink2">
          {setText(c)}
          {c.measure === 'e1rm' ? ` · ${t('report.e1rm', { value: fmt(c.value) })}` : ''}
        </Text>
      </View>
      <Text variant="label" tone={tone} style={styles.gain}>
        {value}
      </Text>
    </Pressable>
  );

  const body = () => {
    if (!report) return null;
    const { stats, before, records, changes, muscles, biggest, goalWeeks, firstTimes } = report;
    const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b - 1) * 100) : null);
    const delta = (d: number | null, suffix = '') => (d === null ? null : { text: d === 0 ? '=' : signed(d, `${Math.abs(d)}${suffix}`), up: d > 0 });
    const big = stats.volume >= 10000;
    const tiles: { label: string; value: string; unit?: string; delta: ReturnType<typeof delta> }[] = [
      { label: t('home.stats.workouts'), value: String(stats.workouts), delta: delta(before.workouts ? stats.workouts - before.workouts : null) },
      { label: t('home.stats.volume'), value: big ? fmt(stats.volume / 1000) : fmt(stats.volume, 0), unit: big ? 't' : 'kg', delta: delta(pct(stats.volume, before.volume), ' %') },
      { label: t('home.stats.sets'), value: String(stats.sets), delta: delta(pct(stats.sets, before.sets), ' %') },
      { label: t('home.stats.duration'), value: formatMinutes(stats.minutes), delta: delta(pct(stats.minutes, before.minutes), ' %') },
    ];
    const compared = t(`report.${kind}.${report.current ? 'vsSoFar' : 'vs'}`);

    if (!stats.workouts)
      return (
        <GlassCard style={styles.card}>
          <Text variant="heading">{t(`report.${kind}.${report.current ? 'emptyCurrent' : 'empty'}`)}</Text>
          <Text tone="ink2">{t(report.current ? 'report.emptyHint' : 'report.emptyPastHint')}</Text>
          {latest ? (
            <Button variant="secondary" label={t('report.seeLast')} onPress={() => go(kind, offsetOf(kind, now, new Date(latest.started_at)))} />
          ) : null}
        </GlassCard>
      );

    const change = (c: ExerciseChange) => c.value / (c.before ?? c.value) - 1;
    const up = changes.filter((c) => change(c) >= STABLE).length;
    const down = changes.filter((c) => change(c) <= -STABLE).length;
    const byVolume = report.trend.some((p) => p.stats.volume > 0);
    const facts: { icon: 'flag-outline' | 'barbell-outline' | 'sparkles-outline'; text: string; onPress?: () => void }[] = [];
    if (kind === 'week')
      facts.push({ icon: 'flag-outline', text: t(stats.workouts >= goal ? 'report.goalDone' : 'report.goalNot', { done: stats.workouts, goal }) });
    else if (goalWeeks.total)
      facts.push({ icon: 'flag-outline', text: t('report.goalWeeks', { count: goalWeeks.total, reached: goalWeeks.reached, goal }) });
    if (biggest && stats.workouts > 1)
      facts.push({
        icon: 'barbell-outline',
        text: t('report.biggest', {
          name: biggest.workout.name,
          date: date(new Date(biggest.workout.started_at), { weekday: 'long', day: 'numeric', month: 'long' }),
          volume: kg(biggest.volume),
        }),
        onPress: () => router.push({ pathname: '/workout-log/[id]', params: { id: biggest.workout.id } }),
      });
    if (firstTimes) facts.push({ icon: 'sparkles-outline', text: t('report.firstTimes', { count: firstTimes }) });

    return (
      <>
        <GlassCard style={styles.card}>
          <View style={styles.tiles}>
            {tiles.map((s) => (
              <View key={s.label} style={styles.tile}>
                <Text variant="caption" tone="ink2">
                  {s.label}
                </Text>
                <Text style={[styles.value, { color: theme.ink }]} numberOfLines={1} adjustsFontSizeToFit>
                  {s.value}
                  {s.unit ? <Text style={[styles.unit, { color: theme.ink2 }]}> {s.unit}</Text> : null}
                </Text>
                {s.delta ? (
                  <Text variant="label" tone={s.delta.up ? 'okText' : 'ink2'}>
                    {s.delta.text}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
          <Text variant="caption" tone="ink2">
            {before.workouts ? compared : t('report.nothingBefore')}
          </Text>
        </GlassCard>

        <GlassCard style={styles.card}>
          <Text variant="heading">{t('home.insightTitle')}</Text>
          {facts.map((f) => (
            <Pressable key={f.icon} disabled={!f.onPress} onPress={f.onPress} accessibilityRole={f.onPress ? 'button' : undefined} style={styles.fact}>
              <Ionicons name={f.icon} size={20} color={theme.accentText} />
              <Text style={styles.flex}>{f.text}</Text>
              {f.onPress ? <Ionicons name="chevron-forward" size={18} color={theme.ink2} /> : null}
            </Pressable>
          ))}
        </GlassCard>

        <GlassCard style={styles.card}>
          <View style={styles.head}>
            <Ionicons name="trophy" size={20} color={records.length ? theme.record : theme.ink2} />
            <Text variant="heading" style={styles.flex}>
              {records.length ? t('report.recordsCount', { count: records.length }) : t('report.records')}
            </Text>
          </View>
          <Text variant="caption" tone="ink2">
            {t(records.length ? 'report.recordsHint' : report.hasHistory ? `report.${kind}.noRecord` : 'report.noHistory')}
          </Text>
          {records.length ? <View>{(allRecords ? records : records.slice(0, SHOWN)).map((r) => line(r, gainText(r), 'okText'))}</View> : null}
          {records.length > SHOWN && !allRecords ? (
            <Button variant="secondary" label={t('report.showAll', { count: records.length })} onPress={() => setAllRecords(true)} />
          ) : null}
        </GlassCard>

        {changes.length ? (
          <GlassCard style={styles.card}>
            <Text variant="heading">{t('report.changes')}</Text>
            <Text variant="caption" tone="ink2">
              {t(`report.${kind}.changesHint`)} {t('report.changesCount', { up, stable: changes.length - up - down, down })}
            </Text>
            <View>
              {(allChanges ? changes : changes.slice(0, SHOWN)).map((c) => {
                const d = change(c);
                const stable = Math.abs(d) < STABLE;
                return line(c, stable ? t('report.stable') : signed(d, `${fmt(Math.abs(d) * 100, 0)} %`), !stable && d > 0 ? 'okText' : 'ink2');
              })}
            </View>
            {changes.length > SHOWN && !allChanges ? (
              <Button variant="secondary" label={t('report.showAll', { count: changes.length })} onPress={() => setAllChanges(true)} />
            ) : null}
          </GlassCard>
        ) : null}

        {muscles.length ? (
          <GlassCard style={styles.card}>
            <Text variant="heading">{t('report.muscles')}</Text>
            <Text variant="caption" tone="ink2">
              {before.workouts ? t('report.musclesHint') : t('home.musclesHint')}
            </Text>
            <MuscleBars muscles={before.workouts ? muscles : muscles.map(({ muscle, sets }) => ({ muscle, sets }))} />
          </GlassCard>
        ) : null}

        <GlassCard style={styles.card}>
          <Text variant="heading">{t(byVolume ? `report.${kind}.trendVolume` : `report.${kind}.trendWorkouts`)}</Text>
          <AreaChart
            values={report.trend.map((p) => (byVolume ? p.stats.volume : p.stats.workouts))}
            labels={report.trend.map((p, i) =>
              kind === 'month' ? date(p.start, { month: 'short' }) : i % 2 ? date(p.start, { day: 'numeric', month: 'short' }) : '',
            )}
            lastLabel={byVolume ? kg(stats.volume) : String(stats.workouts)}
            label={t(byVolume ? `report.${kind}.trendVolume` : `report.${kind}.trendWorkouts`)}
          />
        </GlassCard>

        <Button
          variant="secondary"
          label={t('report.share')}
          loading={sharing}
          onPress={share}
          icon={<Ionicons name="share-outline" size={20} color={theme.ink} />}
        />
      </>
    );
  };

  return (
    <CoachScreen title={t('report.title')} intro={t('report.intro')}>
      <View style={styles.choices}>
        <Choice label={t('report.week.name')} selected={kind === 'week'} onPress={() => go('week', kind === 'week' ? offset : 0)} />
        <Choice label={t('report.month.name')} selected={kind === 'month'} onPress={() => go('month', kind === 'month' ? offset : 0)} />
      </View>
      <View style={styles.nav}>
        <Arrow icon="chevron-back" label={t(`report.${kind}.previous`)} disabled={!hasOlder} onPress={() => go(kind, offset - 1)} />
        <View style={styles.flex} accessibilityLiveRegion="polite">
          <Text variant="heading" style={styles.center}>
            {label}
          </Text>
          {relative ? (
            <Text variant="caption" tone="ink2" style={styles.center}>
              {relative}
            </Text>
          ) : null}
        </View>
        <Arrow icon="chevron-forward" label={t(`report.${kind}.next`)} disabled={offset >= 0} onPress={() => go(kind, offset + 1)} />
      </View>
      {pending ? <Text tone="ink2">{t('home.pending', { count: pending })}</Text> : null}
      {report ? (
        body()
      ) : failed ? (
        <GlassCard style={styles.card}>
          <Text tone="ink2">{t('home.loadError')}</Text>
          <Button
            variant="secondary"
            label={t('home.retry')}
            onPress={() => {
              setFailed(false);
              void fetchAllWorkouts().then(receive);
            }}
          />
        </GlassCard>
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

function Arrow({ icon, label, disabled, onPress }: { icon: 'chevron-back' | 'chevron-forward'; label: string; disabled: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={disabled}
      style={({ pressed }) => [styles.arrow, { backgroundColor: theme.surface2, opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }]}>
      <Ionicons name={icon} size={20} color={theme.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  loader: { marginTop: Spacing.five },
  choices: { flexDirection: 'row', gap: Spacing.two },
  nav: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 52 },
  arrow: { width: TouchTarget, height: TouchTarget, borderRadius: TouchTarget / 2, alignItems: 'center', justifyContent: 'center' },
  card: { gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three },
  tile: { width: '50%', paddingRight: Spacing.two },
  value: { fontFamily: Fonts.display, fontSize: 24, lineHeight: 30 },
  unit: { fontFamily: Fonts.medium, fontSize: 13 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 36 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: TouchTarget + 8,
    paddingVertical: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  gain: { fontFamily: Fonts.semibold },
});
