import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { BarList, LinkText, Panel, Pills, StatCard, type Bar, type IconName } from '@/components/admin/parts';
import { TrendChart } from '@/components/admin/trend-chart';
import { FormError } from '@/components/auth/auth-screen';
import { Text } from '@/components/ui/text';
import INVITES from '@/constants/invites.json';
import { Fonts, GymColors, Radius, Spacing } from '@/constants/theme';
import { useIsLight, useTheme } from '@/hooks/use-theme';
import type { AdminStats, Metric, Period, Share } from '@/lib/admin';
import { usePrefs } from '@/lib/prefs';

const PAGES = ['overview', 'people', 'invites', 'feedback'] as const;
type PageKey = (typeof PAGES)[number];
const PAGE_ICONS: Record<PageKey, IconName> = {
  overview: 'grid-outline',
  people: 'people-outline',
  invites: 'paper-plane-outline',
  feedback: 'chatbubble-ellipses-outline',
};
const PERIODS = ['week', 'month', 'total'] as const;
const METRIC_ICONS: Record<Metric, IconName> = {
  signups: 'person-add-outline',
  active: 'pulse-outline',
  workouts: 'barbell-outline',
  clicks: 'link-outline',
  ai: 'sparkles-outline',
};
const EVENT_ICONS: Record<AdminStats['recent'][number]['kind'], IconName> = {
  signup: 'person-add-outline',
  onboarded: 'checkmark-done-outline',
  first: 'barbell-outline',
  feedback: 'star-outline',
};

type Props = { stats: AdminStats | null; error: string | null; onRefresh: () => Promise<unknown>; onLeave: () => void };

/**
 * Tableau de bord de /admin. Pensé pour un ordinateur (menu à gauche, colonnes) ; sur téléphone, le menu passe en haut.
 * Il garde les couleurs de djym mais pas la mise en page de l'app : c'est un outil de lecture, dense et calme.
 */
export function AdminDashboard({ stats, error, onRefresh, onLeave }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const light = useIsLight();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const setThemeMode = usePrefs((s) => s.setThemeMode);
  const [page, setPage] = useState<PageKey>('overview');
  const [period, setPeriod] = useState<Period>('week');
  const [folded, setFolded] = useState(false);
  const [busy, setBusy] = useState(false);
  const desk = width >= 900;

  const refresh = async () => {
    setBusy(true);
    await onRefresh();
    setBusy(false);
  };
  const time = stats ? new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(stats.loadedAt) : null;

  const tools = (
    <View style={styles.tools}>
      {desk && time ? (
        <Text variant="caption" tone="ink2" style={styles.time}>
          {t('admin.updated', { time })}
        </Text>
      ) : null}
      <Tool icon="refresh" label={t('admin.refresh')} onPress={() => void refresh()} busy={busy} />
      <Tool icon={light ? 'moon-outline' : 'sunny-outline'} label={t(light ? 'admin.dark' : 'admin.light')} onPress={() => setThemeMode(light ? 'dark' : 'light')} />
      {desk ? null : <Tool icon="log-out-outline" label={t('auth.signOut')} onPress={onLeave} />}
    </View>
  );

  const content = (
    <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { padding: desk ? 28 : 14, paddingBottom: 28 + insets.bottom }]}>
      <FormError message={error} />
      {stats ? (
        <>
          {page === 'feedback' ? null : (
            <View style={styles.bar}>
              <Text accessibilityRole="header" style={styles.section}>
                {t('admin.summary')}
              </Text>
              <Pills
                label={t('admin.summary')}
                items={PERIODS.map((key) => ({ key, label: t(`admin.periods.${key}`) }))}
                value={period}
                onChange={setPeriod}
              />
            </View>
          )}
          {page === 'overview' ? <Overview stats={stats} period={period} onOpen={setPage} /> : null}
          {page === 'people' ? <People stats={stats} period={period} /> : null}
          {page === 'invites' ? <Invites stats={stats} period={period} /> : null}
          {page === 'feedback' ? <Feedback stats={stats} /> : null}
        </>
      ) : null}
    </ScrollView>
  );

  if (!desk)
    return (
      <View style={[styles.flex, { backgroundColor: theme.surface, paddingTop: insets.top }]}>
        <View style={styles.mobileHead}>
          <Logo />
          <Text accessibilityRole="header" style={[styles.pageTitle, styles.flex]}>
            {t(`admin.pages.${page}`)}
          </Text>
          {tools}
        </View>
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileMenu}>
            {PAGES.map((key) => (
              <MenuItem key={key} icon={PAGE_ICONS[key]} label={t(`admin.pages.${key}`)} on={key === page} onPress={() => setPage(key)} />
            ))}
          </ScrollView>
        </View>
        {content}
      </View>
    );

  return (
    <View style={[styles.desk, { backgroundColor: theme.surface }]}>
      <View style={[styles.side, folded && styles.sideFolded]}>
        <View style={[styles.sideHead, folded && styles.sideHeadFolded]}>
          <Logo />
          {folded ? null : <Text style={[styles.brand, styles.flex]}>djym</Text>}
          <Tool icon={folded ? 'chevron-forward' : 'chevron-back'} label={t(folded ? 'admin.menuOpen' : 'admin.menu')} onPress={() => setFolded(!folded)} bare />
        </View>
        <View style={styles.menu} accessibilityRole="menu">
          {PAGES.map((key) => (
            <MenuItem key={key} icon={PAGE_ICONS[key]} label={t(`admin.pages.${key}`)} on={key === page} folded={folded} onPress={() => setPage(key)} />
          ))}
        </View>
        <View style={styles.flex} />
        <View style={styles.menu}>
          <OpenApp folded={folded} />
          <MenuItem icon="log-out-outline" label={t('auth.signOut')} folded={folded} onPress={onLeave} />
        </View>
      </View>
      <View style={[styles.main, { backgroundColor: theme.bg, borderColor: theme.line }]}>
        <View style={[styles.head, { borderBottomColor: theme.line }]}>
          <Text accessibilityRole="header" style={styles.pageTitle}>
            {t(`admin.pages.${page}`)}
          </Text>
          {tools}
        </View>
        {content}
      </View>
    </View>
  );
}

function OpenApp({ folded }: { folded: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  return <MenuItem icon="phone-portrait-outline" label={t('admin.open')} folded={folded} onPress={() => router.push('/')} />;
}

function Logo() {
  return <Image source={require('@/assets/images/icon.png')} style={styles.logo} accessibilityLabel="djym" />;
}

function MenuItem({ icon, label, on, folded, onPress }: { icon: IconName; label: string; on?: boolean; folded?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-current={on ? 'page' : undefined}
      style={({ hovered }) => [styles.item, folded && styles.itemFolded, { backgroundColor: on ? theme.primary : hovered ? theme.surface2 : 'transparent' }]}>
      <Ionicons name={icon} size={18} color={on ? theme.onPrimary : theme.ink} />
      {folded ? null : (
        <Text variant="label" tone={on ? 'onPrimary' : 'ink'} numberOfLines={1}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

function Tool({ icon, label, onPress, busy, bare }: { icon: IconName; label: string; onPress: () => void; busy?: boolean; bare?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ hovered }) => [styles.tool, { borderColor: bare ? 'transparent' : theme.line, backgroundColor: hovered ? theme.surface2 : bare ? 'transparent' : theme.bg }]}>
      {busy ? <ActivityIndicator size="small" color={theme.ink2} /> : <Ionicons name={icon} size={17} color={theme.ink} />}
    </Pressable>
  );
}

/** Deux colonnes quand la place le permet, sinon l'une sous l'autre. */
function Columns({ left, right }: { left: ReactNode; right: ReactNode }) {
  const { width } = useWindowDimensions();
  const wide = width >= 1160;
  return (
    <View style={wide ? styles.columns : styles.stack}>
      <View style={[styles.stack, wide && styles.leftColumn]}>{left}</View>
      <View style={[styles.stack, wide && styles.rightColumn]}>{right}</View>
    </View>
  );
}

function Cards({ stats, period, metrics }: { stats: AdminStats; period: Period; metrics: Metric[] }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { now, before } = stats.windows[period];
  const number = (n: number) => new Intl.NumberFormat(i18n.language).format(n);
  const basis = width >= 1060 ? '20%' : '40%';
  return (
    <View style={[styles.cards, { backgroundColor: theme.surface }]}>
      <StatCard
        basis={basis}
        icon="people-outline"
        label={t('admin.accounts')}
        value={number(stats.accounts)}
        delta={period === 'total' ? undefined : now.signups}
        note={t(`admin.gained.${period}`)}
      />
      {metrics.map((m) => (
        <StatCard
          key={m}
          basis={basis}
          icon={METRIC_ICONS[m]}
          label={t(`admin.metrics.${m}`)}
          value={number(now[m])}
          delta={before ? now[m] - before[m] : undefined}
          before={before?.[m]}
          note={t(`admin.versus.${period}`)}
        />
      ))}
    </View>
  );
}

function Trend({ stats, period, metrics }: { stats: AdminStats; period: Period; metrics: Metric[] }) {
  const { t, i18n } = useTranslation();
  const [chosen, setMetric] = useState<Metric>(metrics[0]);
  const points = period === 'total' ? stats.months : period === 'month' ? stats.days : stats.days.slice(-7);
  const format = new Intl.DateTimeFormat(
    i18n.language,
    period === 'total' ? { month: 'short', year: '2-digit' } : period === 'month' ? { day: 'numeric', month: 'short' } : { weekday: 'short', day: 'numeric' },
  );
  const name = t(`admin.metrics.${chosen}`);
  return (
    <Panel
      title={metrics.length > 1 ? t('admin.trend') : name}
      hint={t(`admin.metricHints.${chosen}`)}
      right={
        metrics.length > 1 ? (
          <Pills label={t('admin.trend')} items={metrics.map((key) => ({ key, label: t(`admin.metrics.${key}`) }))} value={chosen} onChange={setMetric} />
        ) : null
      }>
      <TrendChart
        key={`${period}-${chosen}`}
        name={name}
        // midi évite de tomber la veille selon le fuseau
        points={points.map((p) => ({ label: format.format(new Date(`${p.start}T12:00:00`)), value: p[chosen] }))}
      />
    </Panel>
  );
}

function Overview({ stats, period, onOpen }: { stats: AdminStats; period: Period; onOpen: (p: PageKey) => void }) {
  const { t, i18n } = useTranslation();
  const invites = useInviteBars(stats, period);
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'short' });
  const busiest = stats.windows[period].weekdays;
  return (
    <>
      <Cards stats={stats} period={period} metrics={['active', 'workouts', 'clicks']} />
      <Columns
        left={
          <>
            <Trend stats={stats} period={period} metrics={['active', 'signups', 'workouts', 'ai']} />
            <Funnel funnel={stats.funnel} />
            <Panel title={t('admin.topInvites')} right={<LinkText label={t('admin.all')} onPress={() => onOpen('invites')} />}>
              <BarList bars={invites.slice(0, 2).map((b) => ({ ...b, note: undefined }))} />
            </Panel>
          </>
        }
        right={
          <>
            <Recent stats={stats} />
            <Panel title={t('admin.weekdays')}>
              {/* le 1er janvier 2024 était un lundi */}
              <BarList inline bars={busiest.map((value, i) => ({ key: String(i), label: weekday.format(new Date(2024, 0, i + 1, 12)), value }))} />
            </Panel>
          </>
        }
      />
    </>
  );
}

/** Où les gens s'arrêtent, du compte créé à la troisième séance. */
function Funnel({ funnel }: { funnel: AdminStats['funnel'] }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const steps = ['accounts', 'onboarded', 'first', 'third'] as const;
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent', maximumFractionDigits: 0 });
  return (
    <Panel title={t('admin.funnel')}>
      <View style={styles.funnel}>
        {steps.map((s) => {
          const share = funnel.accounts ? funnel[s] / funnel.accounts : 0;
          return (
            <View key={s} style={styles.step}>
              <Text variant="caption" tone="ink2">
                {t(`admin.funnelSteps.${s}`)}
              </Text>
              <View style={styles.stepLine}>
                <Text style={styles.stepValue}>{new Intl.NumberFormat(i18n.language).format(funnel[s])}</Text>
                <Text variant="caption" tone="ink2">
                  {percent.format(share)}
                </Text>
              </View>
              <View style={[styles.stepTrack, { backgroundColor: theme.surface2 }]}>
                <View style={[styles.stepFill, { width: `${share * 100}%`, backgroundColor: theme.active }]} />
              </View>
            </View>
          );
        })}
      </View>
    </Panel>
  );
}

function Recent({ stats }: { stats: AdminStats }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const ago = useAgo(stats.loadedAt);
  return (
    <Panel title={t('admin.recent')}>
      {stats.recent.length ? (
        <View style={styles.events}>
          {stats.recent.map((e, i) => (
            <View key={`${e.at}-${i}`} style={styles.event}>
              <View style={[styles.eventIcon, { backgroundColor: theme.surface2 }]}>
                <Ionicons name={EVENT_ICONS[e.kind]} size={16} color={theme.ink} />
              </View>
              <Text variant="label" style={styles.flex}>
                {t(`admin.events.${e.kind}`)}
              </Text>
              <Text variant="caption" tone="ink2">
                {ago(e.at)}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <Text tone="ink2">{t('admin.empty')}</Text>
      )}
    </Panel>
  );
}

function People({ stats, period }: { stats: AdminStats; period: Period }) {
  const { t } = useTranslation();
  const label = (field: 'provider' | 'language' | 'equipment' | 'experience', { key }: Share) => {
    if (key === 'email' || key === 'google') return t(`admin.provider.${key}`);
    if (key === 'fr' || key === 'en') return t(`admin.language.${key}`);
    if (field === 'equipment' && key) return t(`onboarding.equipments.${key as 'gym'}`);
    if (field === 'experience' && key) return t(`onboarding.experiences.${key as 'beginner'}`);
    return key ?? t('admin.unknown');
  };
  return (
    <>
      <Cards stats={stats} period={period} metrics={['signups', 'active', 'ai']} />
      <Trend stats={stats} period={period} metrics={['signups', 'active']} />
      <View style={styles.grid}>
        {(['provider', 'language', 'equipment', 'experience'] as const).map((field) => (
          <Panel key={field} title={t(`admin.people.${field}`)} style={styles.half}>
            <BarList bars={(stats.people[field] ?? []).map((s) => ({ key: s.key ?? '-', label: label(field, s), value: s.count }))} />
          </Panel>
        ))}
      </View>
    </>
  );
}

function Invites({ stats, period }: { stats: AdminStats; period: Period }) {
  const { t } = useTranslation();
  const bars = useInviteBars(stats, period);
  return (
    <>
      <Trend stats={stats} period={period} metrics={['clicks']} />
      <Panel title={t('admin.topInvites')}>
        <BarList bars={bars} />
      </Panel>
    </>
  );
}

/** Les versions française et anglaise d'une phrase portent le même numéro : on les additionne. */
function useInviteBars(stats: AdminStats, period: Period): Bar[] {
  const { t, i18n } = useTranslation();
  const clicks = (code: string) => stats.invites.find((s) => s.code === code)?.[period] ?? 0;
  return INVITES[i18n.language.startsWith('fr') ? 'fr' : 'en'].phrases
    .map((label, i) => {
      const fr = clicks(`fr-${i + 1}`);
      const en = clicks(`en-${i + 1}`);
      return { key: label, label, value: fr + en, note: en ? t('admin.split', { fr, en }) : undefined };
    })
    .sort((a, b) => b.value - a.value);
}

function Feedback({ stats: { feedback, loadedAt } }: { stats: AdminStats }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const ago = useAgo(loadedAt);
  const count = feedback.ratings.reduce((a, b) => a + b, 0);
  return (
    <Columns
      left={
        <Panel title={t('admin.messages')}>
          {feedback.messages.length ? (
            feedback.messages.map((m, i) => (
              <View key={`${m.at}-${i}`} style={[styles.message, i > 0 && { borderTopWidth: 1, borderTopColor: theme.line }]}>
                <View style={styles.messageHead}>
                  {m.rating ? <Stars value={m.rating} /> : null}
                  <Text variant="caption" tone="ink2">
                    {ago(m.at)}, {t('admin.after', { count: m.workouts })}
                  </Text>
                </View>
                <Text tone={m.message ? 'ink' : 'ink2'} selectable>
                  {m.message ?? t('admin.noMessage')}
                </Text>
              </View>
            ))
          ) : (
            <Text tone="ink2">{t('admin.empty')}</Text>
          )}
        </Panel>
      }
      right={
        <Panel title={t('admin.rating')}>
          <View style={styles.average}>
            <Text style={styles.averageValue}>
              {feedback.average === null ? '–' : new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 1 }).format(feedback.average)}
            </Text>
            <View>
              <Stars value={Math.round(feedback.average ?? 0)} />
              <Text variant="caption" tone="ink2">
                {t('admin.ratings', { count })}
              </Text>
            </View>
          </View>
          <BarList inline bars={[5, 4, 3, 2, 1].map((n) => ({ key: String(n), label: `${n} ★`, value: feedback.ratings[n - 1] ?? 0 }))} />
        </Panel>
      }
    />
  );
}

function Stars({ value }: { value: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.stars} accessible accessibilityLabel={t('feedback.stars', { count: value })}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons key={n} name="star" size={15} color={n <= value ? GymColors.yellow : theme.surface2} />
      ))}
    </View>
  );
}

/** « il y a 2 h », calculé depuis le dernier chargement. */
function useAgo(now: number) {
  const { i18n } = useTranslation();
  const format = new Intl.RelativeTimeFormat(i18n.language, { numeric: 'auto', style: 'short' });
  return (iso: string) => {
    const minutes = Math.min(0, Math.round((new Date(iso).getTime() - now) / 60000));
    if (minutes > -60) return format.format(minutes, 'minute');
    if (minutes > -1440) return format.format(Math.round(minutes / 60), 'hour');
    return format.format(Math.round(minutes / 1440), 'day');
  };
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  desk: { flex: 1, flexDirection: 'row' },
  side: { width: 232, padding: 16, gap: 24 },
  sideFolded: { width: 72, alignItems: 'center', paddingHorizontal: 12 },
  sideHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 },
  sideHeadFolded: { flexDirection: 'column' },
  brand: { fontFamily: Fonts.displayBold, fontSize: 18, lineHeight: 24 },
  logo: { width: 32, height: 32, borderRadius: 9 },
  menu: { gap: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 40, paddingHorizontal: 12, borderRadius: 10 },
  itemFolded: { width: 44, height: 44, paddingHorizontal: 0, justifyContent: 'center' },
  main: { flex: 1, marginVertical: 10, marginRight: 10, borderWidth: 1, borderRadius: 24, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, minHeight: 68, borderBottomWidth: 1 },
  pageTitle: { fontFamily: Fonts.medium, fontSize: 21, lineHeight: 28 },
  section: { fontFamily: Fonts.medium, fontSize: 18, lineHeight: 24 },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tool: { width: 38, height: 38, borderRadius: Radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  time: { marginRight: 6 },
  mobileHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  mobileMenu: { gap: 4, paddingHorizontal: 14, paddingBottom: 10 },
  content: { gap: Spacing.three, width: '100%', maxWidth: 1360, alignSelf: 'center' },
  bar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 8, borderRadius: 20 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  stack: { gap: Spacing.three },
  leftColumn: { flex: 2, minWidth: 0 },
  rightColumn: { flex: 1, minWidth: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  half: { flexGrow: 1, flexBasis: '40%', minWidth: 280 },
  funnel: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 20 },
  step: { flexGrow: 1, flexBasis: 120, gap: 6 },
  stepLine: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  stepValue: { fontFamily: Fonts.medium, fontSize: 24, lineHeight: 30 },
  stepTrack: { height: 6, borderRadius: Radius.pill, overflow: 'hidden' },
  stepFill: { height: 6, borderRadius: Radius.pill },
  events: { gap: 14 },
  event: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eventIcon: { width: 34, height: 34, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  message: { gap: 6, paddingVertical: 4 },
  messageHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingTop: 12 },
  average: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  averageValue: { fontFamily: Fonts.medium, fontSize: 40, lineHeight: 46 },
  stars: { flexDirection: 'row', gap: 2 },
});
