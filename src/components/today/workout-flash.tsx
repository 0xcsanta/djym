import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { useWorkout } from '@/lib/workout-store';

/** Juste après une séance : enregistrée, ou gardée sur le téléphone en attendant le réseau. */
export function WorkoutFlash() {
  const { t } = useTranslation();
  const theme = useTheme();
  const userId = useAuth().session?.user.id;
  const flash = useWorkout((s) => s.flash);
  const waiting = useWorkout((s) => s.pending.filter((p) => p.userId === userId).length);

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => useWorkout.getState().clearFlash(), 6000);
    return () => clearTimeout(id);
  }, [flash]);

  if (waiting > 0 && userId)
    return (
      <View style={styles.row} accessibilityLiveRegion="polite">
        <Ionicons name="cloud-offline-outline" size={20} color={theme.ink2} />
        <Text variant="label" tone="ink2" style={styles.flex}>
          {t('workout.pending', { count: waiting })}
        </Text>
        <Button variant="ghost" label={t('home.retry')} onPress={() => void useWorkout.getState().sync(userId)} />
      </View>
    );
  if (flash !== 'saved') return null;
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <Ionicons name="checkmark-circle" size={20} color={theme.okText} />
      <Text variant="label" tone="okText" style={styles.flex}>
        {t('workout.saved')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
