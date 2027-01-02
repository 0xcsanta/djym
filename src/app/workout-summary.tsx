import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachPrompt } from '@/components/coach/coach-prompt';
import { FeedbackSheet } from '@/components/feedback/feedback-sheet';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Colors, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { useAuth } from '@/lib/auth-context';
import { fetchLatestWeight } from '@/lib/body';
import { estimateKcal } from '@/lib/calories';
import { useExerciseLibrary } from '@/lib/exercises';
import { feedbackDue, useFeedback, type FeedbackDue } from '@/lib/feedback';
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
  const weightText = useWeight();
  const router = useRouter();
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
    void fetchLatestWeight(userId).then(setWeight);
  }, [userId]);

  // un avis à demander ? on compte une fois la séance envoyée
  const [due, setDue] = useState<FeedbackDue | null>(null);
  const [asking, setAsking] = useState(false);
  const waiting = useWorkout((s) => s.pending.some((p) => p.userId === userId));
  useEffect(() => {
    if (!userId || waiting) return;
    let gone = false;
    void feedbackDue(userId).then((d) => !gone && setDue(d));
    return () => {
      gone = true;
    };
  }, [userId, waiting]);

  const leave = () => {
    useWorkout.getState().clearLastFinished();
    router.dismissTo('/train');
  };
  const close = () => {
    if (!due || !userId) return leave();
    useFeedback.getState().setAsked(userId, due.step);
    setAsking(true);
  };

  // ouverte sans séance (rechargement de la page) : retour à l'entraînement
  useEffect(() => {
    if (!summary) router.dismissTo('/train');
  }, [summary, router]);

  if (!summary) return <View style={[styles.flex, { backgroundColor: theme.bg }]} />;

  const ms = new Date(summary.endedAt).getTime() - new Date(summary.startedAt).getTime();
  const minutes = Math.min(MAX_MINUTES, ms / 60000);
  const kcal = weight ? estimateKcal(weight, minutes) : null;
  const volume = weightText.total(summary.volume);
  const duration = formatElapsed(ms);
  const name = (r: { names: { fr: string; en: string } }) => (lang.startsWith('fr') ? r.names.fr : r.names.en);
  const date = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(summary.startedAt));

  const share = async () => {
    setSharing(true);
    await shareCard(
      {
        title: summary.name,
        caption: t('summary.caption'),
        date,
        stats: [
          { value: duration, label: t('workout.duration') },
          { value: volume, label: t('workout.volume') },
          { value: String(summary.sets), label: t('workout.sets') },
          kcal
            ? { value: `≈ ${formatNumber(kcal, lang)}`, label: t('summary.kcal') }
            : { value: String(summary.records.length), label: t('workout.records') },
        ],
        records: summary.records.map((r) => `${name(r)}, ${t('summary.e1rm', { value: weightText.text(r.e1rm, 1) })}`),
        recordsTitle: t('summary.records'),
        footer: t('summary.footer'),
        colors: { bg: Colors.bg, primary: Colors.primary, ink: Colors.ink, ink2: Colors.ink2, tile: Colors.surface },
      },
      t('summary.shareText', { name: summary.name, volume, duration }),
    );
    setSharing(false);
  };

  return (
    <>
      <Page
        footer={
          <>
            <Button label={t('summary.done')} onPress={close} />
            <Button variant="ghost" label={t('summary.share')} onPress={share} loading={sharing} />
          </>
        }>
        <View style={styles.head}>
          <Text tone="ink2">{t('summary.caption')}</Text>
          <Text variant="hero" accessibilityRole="header">
            {summary.name}
          </Text>
        </View>

        {summary.records.length ? (
          <Rows title={t('summary.recordsCount', { count: summary.records.length })}>
            {summary.records.map((r, i) => (
              <Row
                key={i}
                leading={<Ionicons name="trophy" size={18} color={theme.record} />}
                label={name(r)}
                value={t('summary.e1rm', { value: weightText.text(r.e1rm, 1) })}
                valueTone="record"
              />
            ))}
          </Rows>
        ) : null}

        <Rows>
          <Row label={t('workout.duration')} value={duration} valueTone="ink" />
          <Row label={t('workout.sets')} value={String(summary.sets)} valueTone="ink" />
          <Row label={t('workout.volume')} hint={t('summary.volumeHint')} value={volume} valueTone="ink" />
          {kcal ? (
            <Row label={t('summary.kcal')} hint={t('summary.kcalNote')} value={`≈ ${formatNumber(kcal, lang)}`} valueTone="ink" />
          ) : null}
        </Rows>
        {weight === null ? (
          <Text variant="caption" tone="ink2">
            {t('summary.kcalHint')}
          </Text>
        ) : null}
      </Page>
      {due && userId ? <FeedbackSheet userId={userId} due={due} visible={asking} onClose={leave} /> : null}
      <CoachPrompt kind="stretch" visible={stretch === 'open'} zones={zones} onClose={() => setStretch('answered')} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: Spacing.one, paddingTop: Spacing.five },
});
