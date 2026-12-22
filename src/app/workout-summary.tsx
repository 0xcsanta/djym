import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { CoachPrompt } from '@/components/coach/coach-prompt';
import { Button } from '@/components/ui/button';
import { GlassCard, ScreenGlow, useGlow } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { fetchLatestWeight } from '@/lib/body';
import { estimateKcal } from '@/lib/calories';
import { useExerciseLibrary } from '@/lib/exercises';
import { usePrefs } from '@/lib/prefs';
import { shareCard } from '@/lib/share-card';
import { formatElapsed, formatNumber } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';
import { zonesOfExercises } from '@/lib/zones';

/** Au-delà, la séance est sans doute restée ouverte : on plafonne la durée pour les calories. */
const MAX_MINUTES = 180;

/** Bilan affiché juste après « Terminer » : stats, records, calories et carte à partager. */
export default function WorkoutSummaryScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const glow = useGlow(36);
  const lang = i18n.language;
  const userId = useAuth().session?.user.id;
  const summary = useWorkout((s) => (s.lastFinished?.userId === userId ? s.lastFinished : null));
  const [weight, setWeight] = useState<number | null | undefined>(undefined);
  const [sharing, setSharing] = useState(false);
  const library = useExerciseLibrary((s) => s.exercises);
  const zones = useMemo(() => zonesOfExercises(summary?.exerciseIds ?? [], library), [summary, library]);
  const [stretch, setStretch] = useState<'later' | 'open' | 'answered'>('later');

  // étirements proposés après un petit temps, pour laisser voir le bilan
  useEffect(() => {
    if (stretch !== 'later' || !zones.length || !usePrefs.getState().stretchPrompt) return;
    const id = setTimeout(() => setStretch('open'), 1200);
    return () => clearTimeout(id);
  }, [stretch, zones]);

  useEffect(() => {
    void fetchLatestWeight().then(setWeight);
  }, []);

  const close = () => {
    useWorkout.getState().clearLastFinished();
    router.dismissTo({ pathname: '/train', params: { section: 'workout' } });
  };

  // ouverte sans séance (rechargement de la page) : retour à l'entraînement
  useEffect(() => {
    if (!summary) router.dismissTo({ pathname: '/train', params: { section: 'workout' } });
  }, [summary, router]);

  if (!summary) return <View style={[styles.flex, { backgroundColor: theme.bg }]} />;

  const ms = new Date(summary.endedAt).getTime() - new Date(summary.startedAt).getTime();
  const minutes = Math.min(MAX_MINUTES, ms / 60000);
  const kcal = weight ? estimateKcal(weight, minutes) : null;
  const volume = `${formatNumber(Math.round(summary.volume), lang)} kg`;
  const duration = formatElapsed(ms);
  const name = (r: { names: { fr: string; en: string } }) => (lang.startsWith('fr') ? r.names.fr : r.names.en);
  const date = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(summary.startedAt),
  );

  const stats = [
    { icon: 'time-outline' as const, value: duration, label: t('workout.duration') },
    { icon: 'barbell-outline' as const, value: volume, label: t('workout.volume') },
    { icon: 'layers-outline' as const, value: String(summary.sets), label: t('workout.sets') },
    kcal
      ? { icon: 'flame-outline' as const, value: `≈ ${formatNumber(kcal, lang)}`, label: t('summary.kcal') }
      : { icon: 'trophy-outline' as const, value: String(summary.records.length), label: t('workout.records') },
  ];

  const share = async () => {
    setSharing(true);
    const records = summary.records.map(
      (r) => `${name(r)} · ${t('summary.e1rm', { value: formatNumber(r.e1rm, lang) })}`,
    );
    await shareCard(
      {
        title: summary.name,
        caption: t('summary.caption'),
        date,
        stats: stats.map((s) => ({ value: s.value, label: s.label })),
        records,
        recordsTitle: t('summary.records'),
        footer: t('summary.footer'),
        colors: { bg: theme.bg, primary: theme.primary, ink: theme.ink, ink2: theme.ink2, tile: theme.surface },
      },
      t('summary.shareText', { name: summary.name, volume, duration }),
    );
    setSharing(false);
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.five },
        ]}>
        <View style={styles.hero}>
          <View style={[styles.badge, glow, { backgroundColor: theme.primary }]}>
            <Ionicons name={summary.records.length ? 'trophy' : 'checkmark'} size={40} color={theme.onPrimary} />
          </View>
          <Text variant="caption" tone="ink2" style={styles.upper}>
            {t('summary.caption')}
          </Text>
          <Text variant="title" style={styles.center} accessibilityRole="header">
            {summary.name}
          </Text>
          <Text tone="ink2" style={styles.capitalize}>
            {date}
          </Text>
        </View>

        <View style={styles.grid}>
          {stats.map((s) => (
            <GlassCard key={s.label} style={styles.tile}>
              <Ionicons name={s.icon} size={20} color={theme.accentText} />
              <Text variant="number">{s.value}</Text>
              <Text variant="caption" tone="ink2">
                {s.label}
              </Text>
            </GlassCard>
          ))}
        </View>

        {summary.records.length ? (
          <GlassCard>
            <Text variant="heading" style={styles.bold}>
              {t('summary.recordsCount', { count: summary.records.length })}
            </Text>
            {summary.records.map((r, i) => (
              <View key={i} style={styles.record}>
                <Ionicons name="trophy" size={18} color={theme.warmup} />
                <Text style={styles.flex} numberOfLines={2}>
                  {name(r)}
                </Text>
                <Text variant="label" style={{ color: theme.accentText, fontFamily: Fonts.bold }}>
                  {t('summary.e1rm', { value: formatNumber(r.e1rm, lang) })}
                </Text>
              </View>
            ))}
          </GlassCard>
        ) : null}

        {weight === null ? (
          <Text variant="caption" tone="ink2" style={styles.center}>
            {t('summary.kcalHint')}
          </Text>
        ) : kcal ? (
          <Text variant="caption" tone="ink2" style={styles.center}>
            {t('summary.kcalNote')}
          </Text>
        ) : null}

        <View style={styles.actions}>
          <Button
            label={t('summary.share')}
            icon={<Ionicons name="share-outline" size={20} color={theme.onPrimary} />}
            onPress={share}
            loading={sharing}
          />
          <Button variant="secondary" label={t('summary.done')} onPress={close} />
        </View>
      </ScrollView>
      <CoachPrompt kind="stretch" visible={stretch === 'open'} zones={zones} onClose={() => setStretch('answered')} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontFamily: Fonts.bold },
  center: { textAlign: 'center' },
  upper: { textTransform: 'uppercase', letterSpacing: 0.8 },
  capitalize: { textTransform: 'capitalize' },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  hero: { alignItems: 'center', gap: Spacing.two, paddingBottom: Spacing.two },
  badge: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  tile: { flexGrow: 1, flexBasis: '40%', gap: 6, padding: 16 },
  record: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  actions: { gap: Spacing.two, marginTop: Spacing.two },
});
