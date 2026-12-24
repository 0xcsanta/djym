import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { ensureExercises, useExerciseLibrary } from '@/lib/exercises';
import type { Routine } from '@/lib/routines';
import { useWorkout } from '@/lib/workout-store';

/** réseau trop lent en salle : on n'attend pas la bibliothèque plus longtemps que ça */
const WAIT_MS = 5000;

/**
 * Lance une séance depuis une routine (ou vide), puis ouvre la séance en plein écran.
 * Si une séance est déjà en cours, on demande quoi faire au lieu de l'écraser.
 */
export function useStartRoutine() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const [pending, setPending] = useState<Routine | 'empty' | null>(null);
  /** aucun exercice de la routine n'est connu sur cet appareil, et pas de réseau pour les charger */
  const [failed, setFailed] = useState<Routine | null>(null);

  /** lancement en attente du réseau : un deuxième appui ne doit pas créer une deuxième séance */
  const busy = useRef(false);

  const launch = async (routine: Routine | 'empty') => {
    if (!userId || busy.current) return;
    if (routine === 'empty') {
      const day = new Intl.DateTimeFormat(i18n.language, { weekday: 'long' }).format(new Date());
      useWorkout.getState().start(userId, t('workout.defaultName', { day }));
    } else {
      const ids = routine.exercises.map((ex) => ex.exerciseId);
      busy.current = true;
      await Promise.race([ensureExercises(ids), new Promise((done) => setTimeout(done, WAIT_MS))]);
      busy.current = false;
      const library = useExerciseLibrary.getState().exercises;
      if (ids.length && !library.some((ex) => ids.includes(ex.id))) {
        setFailed(routine);
        return;
      }
      useWorkout.getState().startFromRoutine(userId, routine, library);
    }
    router.push('/workout');
  };

  const start = (routine: Routine | 'empty') => {
    const active = useWorkout.getState().active;
    if (active && active.userId === userId) setPending(routine);
    else void launch(routine);
  };

  const sheet = (
    <>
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
            if (r) void launch(r);
          }}
        />
      </Sheet>
      <Sheet visible={!!failed} onClose={() => setFailed(null)} title={t('routines.offline')}>
        <SheetAction
          label={t('routines.retry')}
          icon="refresh-outline"
          onPress={() => {
            const r = failed;
            setFailed(null);
            if (r) void launch(r);
          }}
        />
      </Sheet>
    </>
  );

  return { start, startEmpty: () => start('empty'), sheet };
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
