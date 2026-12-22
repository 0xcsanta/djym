import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AreaChart } from '@/components/home/area-chart';
import { GoalRing } from '@/components/home/goal-ring';
import { NutritionCard } from '@/components/home/nutrition-card';
import { SupplementsCard } from '@/components/home/supplements-card';
import { WorkoutSummaryCard } from '@/components/home/workout-summary-card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { GlassCard, ScreenGlow, useGlow } from '@/components/ui/glass';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { useTabBarSpace } from '@/components/ui/tab-bar-space';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary } from '@/lib/exercises';
import {
  addDays,
  fetchWorkouts,
  insights,
  muscleSets,
  statsFor,
  weeklyStats,
  weekStart,
  type LoggedWorkout,
} from '@/lib/feed';
import { useHomeCache } from '@/lib/home-cache';
import { BALANCE_WEEKS, imbalance, toLoads } from '@/lib/muscle-load';
import { usePrefs } from '@/lib/prefs';
import { useProfile } from '@/lib/profile';
import { formatNumber } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

const WEEKS = 8;
const PAGE = 10;
type WeekMetric = 'workouts' | 'volume' | 'minutes';
type IconName = ComponentProps<typeof Ionicons>['name'];

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // petits écrans (iPhone SE, mini) : salutation et anneau plus petits
  const compact = width < 390;
  const greetingSize = Math.round(Math.min(34, Math.max(26, width * 0.075)));
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const pending = useWorkout((s) => s.pending.filter((p) => p.userId === userId).length);
  const hasActive = useWorkout((s) => !!s.active && s.active.userId === userId);
  const library = useExerciseLibrary((s) => s.exercises);
  const goal = usePrefs((s) => s.weeklyGoal);
  const firstName = useProfile((s) => (s.userId === userId ? s.displayName : ''));
  const avatarUrl = useProfile((s) => (s.userId === userId ? s.avatarUrl : null));
  const email = useAuth().session?.user.email ?? '';
  const tabSpace = useTabBarSpace();
  const lang = i18n.language;

  const [freshPeriod, setPeriod] = useState<LoggedWorkout[] | null>(null);
  const [freshRecent, setRecent] = useState<LoggedWorkout[] | null>(null);
  // en attendant la réponse de Supabase : derniers chiffres gardés sur l'appareil
  const cachedPeriod = useHomeCache((s) => (s.userId === userId ? s.period : null));
  const cachedRecent = useHomeCache((s) => (s.userId === userId ? s.recent : null));
  const period = freshPeriod ?? cachedPeriod;
  const recent = freshRecent ?? cachedRecent;
  const [limit, setLimit] = useState(PAGE);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [metric, setMetric] = useState<WeekMetric>('volume');
  const [goalOpen, setGoalOpen] = useState(false);

  const load = useCallback(async (count: number) => {
    const since = addDays(weekStart(new Date()), -7 * (WEEKS - 1));
    const [p, r] = await Promise.all([fetchWorkouts({ since, limit: 300 }), fetchWorkouts({ limit: count })]);
    if (!p || !r) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setPeriod(p);
    setRecent(r);
    if (userId) useHomeCache.getState().save(userId, p, r.slice(0, PAGE));
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void useExerciseLibrary.getState().load();
      if (userId) void useProfile.getState().load(userId);
      void load(limit);
    }, [load, limit, userId]),
  );

  const summary = useMemo(() => {
    if (!period) return null;
    const now = new Date();
    const thisWeek = weekStart(now);
    const cur = statsFor(period, thisWeek, addDays(thisWeek, 7));
    const prev = statsFor(period, addDays(thisWeek, -7), thisWeek);
    const weeks = weeklyStats(period, now, WEEKS);
    const muscleOf = new Map(library.map((e) => [e.id, e.primary_muscle]));
    const weekWorkouts = period.filter((w) => new Date(w.started_at) >= thisWeek);
    const muscles = muscleSets(weekWorkouts, (id) => muscleOf.get(id));
    const days = new Set(weekWorkouts.map((w) => new Date(w.started_at).getDay()));
    // simple remarque, seulement en cas d'écart net entre deux muscles opposés
    const gap = imbalance(toLoads(period), library, now.getTime());
    return { cur, prev, weeks, muscles, days, gap };
  }, [period, library]);

  const tip = useMemo(() => {
    if (!summary) return null;
    const list = insights({ ...summary, goal, topMuscle: summary.muscles[0] });
    return list[0] ?? null;
  }, [summary, goal]);

  const refresh = async () => {
    setRefreshing(true);
    await load(limit);
    setRefreshing(false);
  };

  const hour = new Date().getHours();
  const greeting = t(`home.greeting.${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}`);
  const empty = recent !== null && recent.length === 0;
  const fmtInt = (v: number) => formatNumber(Math.round(v), lang);
  const pct = (cur: number, prev: number) => (prev > 0 ? Math.round((cur / prev - 1) * 100) : null);

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.three, paddingBottom: tabSpace }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.ink2} />}>
        {/* En-tête : date, salutation, accès au profil */}
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text variant="caption" tone="ink2" style={styles.upper}>
              {new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}
            </Text>
            <Text
              variant="display"
              accessibilityRole="header"
              numberOfLines={2}
              style={{ fontSize: greetingSize, lineHeight: Math.round(greetingSize * 1.12) }}>
              {firstName ? `${greeting} ${firstName}` : greeting}
            </Text>
            <Text tone="ink2">{t('home.ready')}</Text>
          </View>
          <Pressable
            onPress={() => router.navigate('/profile')}
            accessibilityRole="button"
            accessibilityLabel={t('tabs.profile')}
            hitSlop={6}>
            <Avatar url={avatarUrl} name={firstName || email} size={46} />
          </Pressable>
        </View>

        {pending > 0 ? (
          <View style={[styles.banner, { backgroundColor: theme.surface2 }]}>
            <Ionicons name="cloud-upload-outline" size={20} color={theme.ink2} />
            <Text variant="label" style={styles.flex}>
              {t('home.pending', { count: pending })}
            </Text>
          </View>
        ) : null}

        {failed && !recent ? (
          <View style={styles.state}>
            <Text tone="ink2">{t('home.loadError')}</Text>
            <Button variant="secondary" label={t('home.retry')} onPress={() => load(limit)} />
          </View>
        ) : !recent || !summary ? (
          <ActivityIndicator color={theme.ink2} style={styles.loader} />
        ) : empty ? (
          <Card>
            <View style={[styles.iconBadge, { backgroundColor: theme.glassLine }]}>
              <Ionicons name="barbell-outline" size={22} color={theme.primary} />
            </View>
            <Text variant="heading">{t('home.welcomeTitle')}</Text>
            <Text tone="ink2">{t('home.welcomeBody')}</Text>
            <CtaButton label={t('home.startWorkout')} onPress={() => router.navigate({ pathname: '/train', params: { section: 'routines' } })} />
            <Button variant="secondary" label={t('home.createRoutine')} onPress={() => router.push('/routine/new')} />
          </Card>
        ) : (
          <>
            {/* Objectif de la semaine : anneau + jours */}
            <Card style={styles.hero}>
              <View style={styles.heroTop}>
                <Pressable
                  onPress={() => setGoalOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('home.goalTitle')} : ${summary.cur.workouts}/${goal}`}
                  accessibilityHint={t('home.goalHint')}>
                  <GoalRing done={summary.cur.workouts} goal={goal} caption={t('home.goalCaption')} size={compact ? 118 : 140} />
                </Pressable>
                <View style={styles.heroSide}>
                  <Text variant="label" tone="ink2" style={styles.upper}>
                    {t('home.goalTitle')}
                  </Text>
                  <MiniStat
                    icon="layers-outline"
                    label={t('home.stats.sets')}
                    value={String(summary.cur.sets)}
                  />
                  <MiniStat
                    icon="time-outline"
                    label={t('home.stats.duration')}
                    value={duration(summary.cur.minutes).value}
                    unit={duration(summary.cur.minutes).unit}
                  />
                </View>
              </View>
              <WeekStrip days={summary.days} lang={lang} />
            </Card>

            <CtaButton
              label={hasActive ? t('routines.resume') : t('home.startWorkout')}
              onPress={() => (hasActive ? router.push('/workout') : router.navigate({ pathname: '/train', params: { section: 'routines' } }))}
            />

            {/* Tuiles */}
            <View style={styles.tiles}>
              <Tile
                icon="barbell-outline"
                label={t('home.stats.volume')}
                value={summary.cur.volume >= 10000 ? formatNumber(Math.round(summary.cur.volume / 100) / 10, lang) : fmtInt(summary.cur.volume)}
                unit={summary.cur.volume >= 10000 ? t('home.units.t') : t('home.units.kg')}
                change={pct(summary.cur.volume, summary.prev.volume)}
              />
              <Tile
                icon="calendar-outline"
                label={t('home.stats.workouts')}
                value={String(summary.cur.workouts)}
                change={pct(summary.cur.workouts, summary.prev.workouts)}
              />
            </View>

            {userId ? <NutritionCard userId={userId} /> : null}
            {userId ? <SupplementsCard userId={userId} /> : null}

            {/* Progression sur 8 semaines */}
            <Card>
              <View style={styles.cardHead}>
                <Text variant="heading" style={styles.flex}>
                  {t('home.weeks')}
                </Text>
              </View>
              <View style={styles.chips}>
                {(['volume', 'workouts', 'minutes'] as WeekMetric[]).map((m) => {
                  const on = m === metric;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => setMetric(m)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={[styles.chip, { backgroundColor: on ? theme.ink : theme.surface2 }]}>
                      <Text variant="label" style={{ color: on ? theme.bg : theme.ink2, fontFamily: Fonts.semibold }}>
                        {t(`home.weekMetrics.${m}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <AreaChart
                values={summary.weeks.map((w) => w.stats[metric])}
                labels={summary.weeks.map((w, i) =>
                  i % 2 === summary.weeks.length % 2 ? '' : new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(w.start),
                )}
                lastLabel={metricText(metric, summary.cur[metric], lang)}
                label={t('home.weekChartLabel', { metric: t(`home.weekMetrics.${metric}`) })}
              />
            </Card>

            {/* À retenir */}
            {tip ? (
              <Card style={styles.insight}>
                <View style={[styles.iconBadge, { backgroundColor: theme.glassLine }]}>
                  <Ionicons name="bulb-outline" size={20} color={theme.primary} />
                </View>
                <View style={styles.flex}>
                  <Text variant="bodyStrong">{t('home.insightTitle')}</Text>
                  <Text tone="ink2">
                    {t(`home.insights.${tip.key}`, {
                      ...tip.params,
                      muscle: summary.muscles[0] ? t(`muscles.${summary.muscles[0].muscle}`) : '',
                    })}
                  </Text>
                </View>
              </Card>
            ) : null}

            {/* Muscles */}
            <Card>
              <View>
                <Text variant="heading">{t('home.muscles')}</Text>
                <Text variant="caption" tone="ink2">
                  {t('home.musclesHint')}
                </Text>
              </View>
              {summary.muscles.length ? (
                summary.muscles.slice(0, 8).map((m) => (
                  <View key={m.muscle} style={styles.muscleRow}>
                    <Text variant="label" style={styles.muscleName} numberOfLines={1}>
                      {t(`muscles.${m.muscle}`)}
                    </Text>
                    <View style={[styles.muscleTrack, { backgroundColor: theme.surface2 }]}>
                      <View
                        style={[styles.muscleBar, { backgroundColor: theme.primary, width: `${(m.sets / summary.muscles[0].sets) * 100}%` }]}
                      />
                    </View>
                    <Text variant="label" style={styles.muscleCount}>
                      {m.sets}
                    </Text>
                  </View>
                ))
              ) : (
                <Text tone="ink2">{t('home.musclesEmpty')}</Text>
              )}
              {summary.gap ? (
                <Text variant="caption" tone="ink2">
                  {t('coach.balance.hint', {
                    weeks: BALANCE_WEEKS,
                    strong: t(`coach.zones.${summary.gap.strong}`),
                    weak: t(`coach.zones.${summary.gap.weak}`),
                    strongSets: summary.gap.strongSets,
                    weakSets: summary.gap.weakSets,
                  })}
                </Text>
              ) : null}
            </Card>

            {/* Dernières séances */}
            <Text variant="heading" accessibilityRole="header" style={styles.sectionTitle}>
              {t('home.recent')}
            </Text>
            {recent.map((w) => (
              <WorkoutSummaryCard
                key={w.id}
                workout={w}
                onPress={() => router.push({ pathname: '/workout-log/[id]', params: { id: w.id } })}
              />
            ))}
            {recent.length >= limit ? (
              <Button variant="secondary" label={t('home.loadMore')} onPress={() => setLimit((l) => l + PAGE)} />
            ) : null}
          </>
        )}

        <Sheet visible={goalOpen} onClose={() => setGoalOpen(false)} title={t('home.goalSheet')}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <SheetAction
              key={n}
              label={t('home.goalOption', { count: n })}
              selected={goal === n}
              onPress={() => {
                usePrefs.getState().setWeeklyGoal(n);
                setGoalOpen(false);
              }}
            />
          ))}
        </Sheet>
      </ScrollView>
    </View>
  );
}

function duration(minutes: number): { value: string; unit: string } {
  const m = Math.round(minutes);
  if (m < 60) return { value: String(m), unit: 'min' };
  return { value: `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`, unit: '' };
}

function metricText(metric: WeekMetric, v: number, lang: string): string {
  if (metric === 'volume') return v >= 10000 ? `${formatNumber(Math.round(v / 100) / 10, lang)} t` : `${formatNumber(Math.round(v), lang)} kg`;
  if (metric === 'minutes') {
    const d = duration(v);
    return `${d.value}${d.unit ? ` ${d.unit}` : ''}`;
  }
  return String(v);
}

function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <GlassCard style={style}>{children}</GlassCard>;
}

function CtaButton({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  const glow = useGlow(30);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.cta,
        glow,
        { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}>
      <Text style={[styles.ctaText, { color: theme.onPrimary }]}>
        {label}
      </Text>
      <Ionicons name="arrow-forward" size={20} color={theme.onPrimary} />
    </Pressable>
  );
}

function MiniStat({ icon, label, value, unit }: { icon: IconName; label: string; value: string; unit?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.mini}>
      <View style={[styles.miniIcon, { backgroundColor: theme.glassLine }]}>
        <Ionicons name={icon} size={16} color={theme.ink} />
      </View>
      <View>
        <Text variant="caption" tone="ink2">
          {label}
        </Text>
        <Text style={[styles.miniValue, { color: theme.ink }]}>
          {value}
          {unit ? <Text style={[styles.unit, { color: theme.ink2 }]}> {unit}</Text> : null}
        </Text>
      </View>
    </View>
  );
}

function Tile({ icon, label, value, unit, change }: { icon: IconName; label: string; value: string; unit?: string; change: number | null }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const up = change !== null && change > 0;
  const down = change !== null && change < 0;
  return (
    <GlassCard style={styles.tile}>
      <View style={styles.tileHead}>
        <View style={[styles.iconBadge, { backgroundColor: theme.glassLine }]}>
          <Ionicons name={icon} size={18} color={theme.ink} />
        </View>
        {change !== null && change !== 0 ? (
          <View style={[styles.delta, { backgroundColor: up ? theme.tabActive : theme.surface2 }]}>
            <Ionicons name={up ? 'arrow-up' : 'arrow-down'} size={12} color={up ? theme.accentText : theme.ink2} />
            <Text variant="caption" style={{ color: up ? theme.accentText : theme.ink2, fontFamily: Fonts.semibold }}>
              {Math.abs(change)} %
            </Text>
          </View>
        ) : null}
      </View>
      <Text variant="label" tone="ink2">
        {label}
      </Text>
      <Text style={[styles.tileValue, { color: theme.ink }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit ? <Text style={[styles.unit, { color: theme.ink2 }]}> {unit}</Text> : null}
      </Text>
      <Text variant="caption" tone="ink2" numberOfLines={1} accessibilityElementsHidden={!down && !up}>
        {up || down ? t('home.vsLastWeek', { value: `${up ? '+' : '−'}${Math.abs(change ?? 0)} %` }) : t('home.sameAsLastWeek')}
      </Text>
    </GlassCard>
  );
}

/** Lundi → dimanche : rond plein les jours avec une séance, entouré pour aujourd'hui. */
function WeekStrip({ days, lang }: { days: Set<number>; lang: string }) {
  const theme = useTheme();
  const glow = useGlow(22);
  const start = weekStart(new Date());
  const today = new Date().getDay();
  const short = new Intl.DateTimeFormat(lang, { weekday: 'narrow' });
  const long = new Intl.DateTimeFormat(lang, { weekday: 'long' });
  return (
    <View style={styles.strip}>
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(start, i);
        const done = days.has(d.getDay());
        const isToday = d.getDay() === today;
        return (
          <View key={i} style={styles.day} accessible accessibilityLabel={`${long.format(d)}${done ? ' ✓' : ''}`}>
            <View
              style={[
                styles.dot,
                done ? glow : null,
                { backgroundColor: done ? theme.primary : theme.surface2, borderColor: isToday ? theme.ink : 'transparent' },
              ]}>
              {done ? <Ionicons name="checkmark" size={15} color={theme.onPrimary} /> : null}
            </View>
            <Text variant="caption" tone={isToday ? 'ink' : 'ink2'} style={isToday ? { fontFamily: Fonts.bold } : undefined}>
              {short.format(d)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  upper: { textTransform: 'uppercase', letterSpacing: 0.6 },
  content: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three, marginBottom: Spacing.one },
  banner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: 12, borderRadius: Radius.md },
  state: { gap: Spacing.two, marginTop: Spacing.four },
  loader: { marginTop: Spacing.five },
  hero: { gap: Spacing.four },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  heroSide: { flex: 1, gap: Spacing.three },
  mini: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  miniIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  miniValue: { fontFamily: Fonts.display, fontSize: 22, lineHeight: 26 },
  unit: { fontFamily: Fonts.medium, fontSize: 13 },
  ctaText: { fontFamily: Fonts.display, fontSize: 17, lineHeight: 22 },
  cta: {
    minHeight: 58,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  tiles: { flexDirection: 'row', gap: Spacing.three },
  tile: { flex: 1, padding: Spacing.three, gap: 4 },
  tileHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.two },
  tileValue: { fontFamily: Fonts.display, fontSize: 30, lineHeight: 34 },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 7, paddingVertical: 3, borderRadius: Radius.pill },
  iconBadge: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardHead: { flexDirection: 'row', alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: -Spacing.two },
  chip: { minHeight: 32, paddingHorizontal: 12, borderRadius: Radius.pill, justifyContent: 'center' },
  insight: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  strip: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 6, flex: 1 },
  dot: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  muscleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  muscleName: { width: 104 },
  muscleTrack: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  muscleBar: { height: '100%', borderRadius: 5 },
  muscleCount: { width: 28, textAlign: 'right', fontFamily: Fonts.semibold },
  sectionTitle: { marginTop: Spacing.two },
});
