import { useEffect } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Plates, Radius, Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { playBeep } from '@/lib/beep';
import { formatClock } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

/** Minuteur de repos en bas de l'écran. Il se base sur l'heure de fin : il reste juste si l'app passe en arrière-plan. */
export function RestBar() {
  const { t } = useTranslation();
  const theme = useTheme();
  const rest = useWorkout((s) => s.rest);
  const { adjustRest, skipRest } = useWorkout.getState();
  const now = useNow(250, !!rest);
  const remaining = rest ? Math.min(rest.total, (rest.endsAt - now) / 1000) : 0;

  useEffect(() => {
    if (rest && remaining <= 0) {
      Vibration.vibrate(600);
      playBeep();
      skipRest();
    }
  }, [rest, remaining, skipRest]);

  if (!rest || remaining <= 0) return null;
  const progress = Math.min(1, Math.max(0, remaining / rest.total));

  return (
    <View style={[styles.bar, { backgroundColor: theme.restBg }]} accessibilityLiveRegion="polite">
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text variant="caption" style={{ color: theme.restInk, opacity: 0.75 }}>
            {t('workout.rest')}
          </Text>
          <Text
            variant="number"
            style={[styles.clock, { color: theme.restInk }]}
            accessibilityLabel={`${t('workout.rest')} ${formatClock(remaining)}`}>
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
            style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.7 : 1 }]}>
            <Text variant="label" style={{ color: theme.restInk, fontWeight: '700' }}>
              {b.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.sleeve}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { marginHorizontal: 10, marginBottom: Spacing.two, borderRadius: Radius.lg, padding: 12, gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flex: { flex: 1 },
  clock: { fontSize: 30, lineHeight: 34 },
  btn: {
    minHeight: 40,
    minWidth: 44,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(127,127,127,0.22)',
  },
  sleeve: { height: 8, borderRadius: 4, backgroundColor: 'rgba(127,127,127,0.3)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: Plates.p10 },
});
