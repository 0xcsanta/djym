import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { Button } from '@/components/ui/button';
import { ScreenGlow, useGlow } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useWakeLock } from '@/hooks/use-wake-lock';
import { playBeep, primeBeep } from '@/lib/beep';
import { mediaUrls, useExerciseLibrary } from '@/lib/exercises';
import { stretchSteps, warmupRepeat, warmupSteps, type GuidedStep } from '@/lib/guided';
import { pick } from '@/lib/programs';
import { formatClock } from '@/lib/workout-math';
import { ZONES, type Region, type Zone } from '@/lib/zones';

/** Temps pour se mettre en place avant chaque minuteur. */
const READY = 6;

type Clock = { phase: 'ready' | 'run'; endsAt: number; total: number; pausedLeft: number | null };
type Position = { index: number; side: number; clock: Clock | null };

const clockFor = (phase: Clock['phase'], seconds: number): Clock => ({
  phase,
  total: seconds,
  endsAt: Date.now() + seconds * 1000,
  pausedLeft: null,
});

/** Début d'une étape : minuteur de préparation si elle est chronométrée, sinon on attend « C'est fait ». */
const enter = (steps: GuidedStep[], index: number, side = 1): Position => ({
  index,
  side,
  clock: steps[index]?.seconds ? clockFor('ready', READY) : null,
});

/** Échauffement ou étirements guidés, étape par étape, avec minuteur. */
export default function GuidedScreen() {
  const params = useLocalSearchParams<{ kind?: string; region?: string; zones?: string; workout?: string }>();
  const warmup = params.kind !== 'stretch';
  const region: Region = params.region === 'upper' || params.region === 'lower' ? params.region : 'full';
  const [steps, setSteps] = useState<GuidedStep[]>(() => {
    if (warmup) return warmupSteps(region);
    const zones = (params.zones ?? '').split(',').filter((z): z is Zone => (ZONES as readonly string[]).includes(z));
    return stretchSteps(zones);
  });
  const [round, setRound] = useState(0);
  const again = () => {
    primeBeep();
    // l'échauffement ne refait que le petit circuit, les étirements reprennent du début
    if (warmup) setSteps(warmupRepeat(region));
    setRound((r) => r + 1);
  };
  return <Player key={round} steps={steps} warmup={warmup} inWorkout={params.workout === '1'} onAgain={again} />;
}

function Player({ steps, warmup, inWorkout, onAgain }: { steps: GuidedStep[]; warmup: boolean; inWorkout: boolean; onAgain: () => void }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const glow = useGlow(30);
  const lang = i18n.language;
  const [pos, setPos] = useState<Position>(() => enter(steps, 0));
  const { index, side, clock } = pos;
  const step = steps[index] as GuidedStep | undefined;
  const running = !!clock && clock.pausedLeft === null;
  const now = useNow(250, running);
  const media = useExerciseLibrary((s) => (step?.slug ? s.exercises.find((e) => e.slug === step.slug) : undefined));
  const urls = mediaUrls(media);
  useWakeLock();

  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/train', params: { section: 'workout' } }));
  const next = () => {
    primeBeep();
    setPos(enter(steps, index + 1));
  };
  const previous = () => setPos(enter(steps, Math.max(0, index - 1)));

  // fin du minuteur : préparation -> tenue -> autre côté -> étape suivante
  useEffect(() => {
    if (!clock || clock.pausedLeft !== null) return;
    const id = setTimeout(() => {
      playBeep();
      Vibration.vibrate(clock.phase === 'ready' ? 80 : 300);
      setPos((p) => {
        const s = steps[p.index];
        if (!p.clock || !s?.seconds) return p;
        if (p.clock.phase === 'ready') return { ...p, clock: clockFor('run', s.seconds) };
        return p.side < (s.sides ?? 1) ? enter(steps, p.index, p.side + 1) : enter(steps, p.index + 1);
      });
    }, Math.max(0, clock.endsAt - Date.now()));
    return () => clearTimeout(id);
  }, [clock, steps]);

  const togglePause = () => {
    primeBeep();
    setPos((p) => {
      if (!p.clock) return p;
      const c = p.clock;
      return {
        ...p,
        clock:
          c.pausedLeft === null
            ? { ...c, pausedLeft: Math.max(0, c.endsAt - Date.now()) }
            : { ...c, endsAt: Date.now() + c.pausedLeft, pausedLeft: null },
      };
    });
  };

  const left = clock ? Math.min(clock.total, (clock.pausedLeft ?? clock.endsAt - now) / 1000) : 0;
  const title = t(warmup ? 'coach.guided.warmup' : 'coach.guided.stretch');

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <View style={[styles.head, { paddingTop: insets.top + Spacing.two }]}>
        <Pressable
          onPress={close}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('coach.guided.close')}
          style={[styles.round, { backgroundColor: theme.surface2 }]}>
          <Ionicons name="close" size={22} color={theme.ink} />
        </Pressable>
        <View style={styles.flex}>
          <Text variant="bodyStrong" accessibilityRole="header">
            {title}
          </Text>
          {step ? (
            <Text variant="caption" tone="ink2">
              {t('coach.guided.step', { n: index + 1, total: steps.length })}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
        <View style={[styles.fill, { backgroundColor: theme.primary, width: `${(index / steps.length) * 100}%` }]} />
      </View>

      {step ? (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            {urls.length ? (
              <View style={styles.mediaBox}>
                <ExerciseAnimation urls={urls} label={pick(step.name, lang)} style={styles.media} />
                <Text variant="caption" tone="ink2" style={styles.center}>
                  {t('coach.guided.credit')}
                </Text>
              </View>
            ) : (
              <View style={[styles.icon, { backgroundColor: theme.tabActive }]}>
                <Ionicons name={warmup ? 'flame-outline' : 'body-outline'} size={40} color={theme.accentText} />
              </View>
            )}
            <Text variant="title" style={styles.center} accessibilityLiveRegion="polite">
              {pick(step.name, lang)}
            </Text>
            {step.seconds ? (
              <View style={styles.center2}>
                {step.sides === 2 ? (
                  <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.bold }}>
                    {t(side === 1 ? 'coach.guided.side1' : 'coach.guided.side2')}
                  </Text>
                ) : null}
                <Text style={[styles.clock, { color: clock?.phase === 'ready' ? theme.warmup : theme.ink }]}>{formatClock(left)}</Text>
                <Text variant="label" tone="ink2">
                  {t(clock?.phase === 'ready' ? 'coach.guided.ready' : 'coach.guided.hold')}
                </Text>
              </View>
            ) : (
              <Text variant="heading" tone="accentText" style={styles.center}>
                {t(step.sides === 2 ? 'coach.guided.repsSides' : 'coach.guided.reps', { count: step.reps ?? 0 })}
              </Text>
            )}
            <Text style={styles.center}>{pick(step.text, lang)}</Text>
            <Text variant="caption" tone="ink2" style={styles.center}>
              {t(warmup ? 'coach.guided.warmupTip' : 'coach.guided.stretchTip')}
            </Text>
          </ScrollView>
          <View style={[styles.foot, { paddingBottom: insets.bottom + Spacing.three }]}>
            {step.seconds ? (
              <Button label={t(running ? 'coach.guided.pause' : 'coach.guided.resume')} variant={running ? 'secondary' : 'primary'} onPress={togglePause} />
            ) : (
              <Button label={t('coach.guided.done')} onPress={next} />
            )}
            <View style={styles.row}>
              <View style={styles.flex}>
                <Button variant="ghost" label={t('coach.guided.previous')} disabled={index === 0} onPress={previous} />
              </View>
              <View style={styles.flex}>
                <Button variant="ghost" label={t('coach.guided.skip')} onPress={next} />
              </View>
            </View>
          </View>
        </>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, styles.end, { paddingBottom: insets.bottom + Spacing.four }]}>
          <View style={[styles.badge, glow, { backgroundColor: theme.primary }]}>
            <Ionicons name={warmup ? 'flame' : 'checkmark'} size={40} color={theme.onPrimary} />
          </View>
          <Text variant="title" style={styles.center} accessibilityLiveRegion="polite">
            {t(warmup ? 'coach.guided.warmupDone' : 'coach.guided.stretchDone')}
          </Text>
          <Text tone="ink2" style={styles.center}>
            {t(warmup ? 'coach.guided.warmupDoneBody' : 'coach.guided.stretchDoneBody')}
          </Text>
          <View style={styles.endActions}>
            <Button label={t(inWorkout ? 'coach.guided.toWorkout' : 'coach.guided.finish')} onPress={close} />
            <Button variant="secondary" label={t(warmup ? 'coach.guided.warmupAgain' : 'coach.guided.stretchAgain')} onPress={onAgain} />
            {warmup ? (
              <Text variant="caption" tone="ink2" style={styles.center}>
                {t('coach.guided.warmupColdHint')}
              </Text>
            ) : null}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const column = { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' } as const;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  center2: { alignItems: 'center', gap: 2 },
  head: { ...column, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.three, paddingBottom: 12 },
  round: { width: TouchTarget, height: TouchTarget, borderRadius: TouchTarget / 2, alignItems: 'center', justifyContent: 'center' },
  track: { ...column, height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  content: { ...column, flexGrow: 1, justifyContent: 'center', gap: Spacing.three, padding: Spacing.three },
  mediaBox: { gap: Spacing.one, alignItems: 'center' },
  media: { width: '100%', maxWidth: 280, aspectRatio: 1, borderRadius: Radius.lg },
  icon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  clock: { fontFamily: Fonts.display, fontSize: 64, lineHeight: 72, fontVariant: ['tabular-nums'] },
  foot: { ...column, gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.two },
  end: { alignItems: 'center' },
  badge: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  endActions: { alignSelf: 'stretch', gap: Spacing.two, marginTop: Spacing.three },
});
