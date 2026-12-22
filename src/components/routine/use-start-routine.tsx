import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary } from '@/lib/exercises';
import type { Routine } from '@/lib/routines';
import { useWorkout } from '@/lib/workout-store';

/**
 * Lance une séance depuis une routine (ou vide), puis ouvre la séance en plein écran.
 * Si une séance est déjà en cours, on demande quoi faire au lieu de l'écraser.
 */
export function useStartRoutine() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const [pending, setPending] = useState<Routine | 'empty' | null>(null);

  const launch = (routine: Routine | 'empty') => {
    if (!userId) return;
    if (routine === 'empty') {
      const day = new Intl.DateTimeFormat(i18n.language, { weekday: 'long' }).format(new Date());
      useWorkout.getState().start(userId, t('workout.defaultName', { day }));
    } else useWorkout.getState().startFromRoutine(userId, routine, useExerciseLibrary.getState().exercises);
    router.push('/workout');
  };

  const start = (routine: Routine | 'empty') => {
    const active = useWorkout.getState().active;
    if (active && active.userId === userId) setPending(routine);
    else launch(routine);
  };

  const sheet = (
    <Sheet visible={!!pending} onClose={() => setPending(null)} title={t('routines.activeTitle')}>
      <Text tone="ink2" style={styles.body}>
        {t('routines.activeBody')}
      </Text>
      <SheetAction
        label={t('routines.resume')}
        icon="play-outline"
        onPress={() => {
          setPending(null);
          router.push('/workout');
        }}
      />
      <SheetAction
        label={t('routines.replace')}
        icon="trash-outline"
        danger
        onPress={() => {
          const r = pending;
          setPending(null);
          if (r) launch(r);
        }}
      />
    </Sheet>
  );

  return { start, startEmpty: () => start('empty'), sheet };
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
