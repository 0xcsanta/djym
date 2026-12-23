import { useEffect } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Enter } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { PagePadding, Plates, TouchTarget } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { playRestEnd } from '@/lib/beep';
import { formatClock } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

/** Minuteur de repos en bas de l'écran. Il se base sur l'heure de fin : il reste juste si l'app passe en arrière-plan. */
export function RestBar() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const rest = useWorkout((s) => s.rest);
  const { adjustRest, skipRest } = useWorkout.getState();
  const now = useNow(250, !!rest);
  const remaining = rest ? Math.min(rest.total, (rest.endsAt - now) / 1000) : 0;

  useEffect(() => {
    if (rest && remaining <= 0) {
      Vibration.vibrate(600);
      playRestEnd();
      skipRest();
    }
  }, [rest, remaining, skipRest]);

  if (!rest || remaining <= 0) return null;
  const progress = Math.min(1, Math.max(0, remaining / rest.total));

  return (
    <Enter y={60} style={[styles.bar, { backgroundColor: theme.restBg }]}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
      <View style={[styles.row, { paddingBottom: Math.max(insets.bottom - 8, 8) }]}>
        <View style={styles.flex} accessibilityRole="timer" accessibilityLabel={`${t('workout.rest')} ${formatClock(remaining)}`}>
          <Text variant="caption" style={{ color: theme.restInk, opacity: 0.75 }}>
            {t('workout.rest')}
          </Text>
          <Text variant="number" style={[styles.clock, { color: theme.restInk }]}>
            {formatClock(remaining)}
          </Text>
        </View>
        {[
          { label: '−15 s', onPress: () => adjustRest(-15) },
          { label: '+15 s', onPress: () => adjustRest(15) },
          { label: t('workout.skip'), onPress: skipRest },
        ].map((b) => (
          <Pressable
            key={b.label}
            onPress={b.onPress}
            accessibilityRole="button"
            style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.6 : 1 }]}>
            <Text variant="bodyStrong" style={{ color: theme.restInk }}>
              {b.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </Enter>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { overflow: 'hidden' },
  track: { height: 4, backgroundColor: 'rgba(127,127,127,0.3)' },
  fill: { height: '100%', backgroundColor: Plates.p10 },
  row: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingLeft: PagePadding, paddingRight: 8 },
  clock: { fontSize: 28, lineHeight: 32 },
  btn: { minHeight: TouchTarget, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center' },
});
