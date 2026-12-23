import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RoutineFigure } from '@/components/routine/routine-figure';
import { Button } from '@/components/ui/button';
import { PressScale } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useRecentLoads } from '@/hooks/use-recent-loads';
import { useTheme } from '@/hooks/use-theme';
import { useExerciseLibrary } from '@/lib/exercises';
import { recovery } from '@/lib/muscle-load';
import { restAfter } from '@/lib/rest';
import type { Routine } from '@/lib/routines';
import { zonesOfExercises } from '@/lib/zones';

/** secondes d'une série, en plus du repos */
const SET_SECONDS = 40;

type Props = { routine: Routine; userId: string | undefined; now: number; onOpen: () => void; onStart: () => void };

/** La prochaine séance : son nom en grand, les muscles allumés, combien de temps prévoir, et un seul bouton. */
export function NextRoutine({ routine, userId, now, onOpen, onStart }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const library = useExerciseLibrary((s) => s.exercises);
  const loads = useRecentLoads(userId);
  const zones = useMemo(
    () =>
      zonesOfExercises(
        routine.exercises.map((ex) => ex.exerciseId),
        library,
      ),
    [routine, library],
  );
  // muscles de cette séance pas encore reposés : dit ici, au moment où ça sert
  const tired = useMemo(
    () => recovery(loads, library).filter((r) => r.readyAt > now && zones.includes(r.zone)),
    [zones, loads, library, now],
  );
  const seconds = routine.exercises.reduce((a, ex) => a + ex.sets.reduce((n, s) => n + restAfter(ex, s) + SET_SECONDS, 0), 0);
  const minutes = Math.max(5, Math.round(seconds / 300) * 5);

  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <PressScale onPress={onOpen} accessibilityRole="button" to={0.98}>
        <Text tone="ink2">{t('today.next')}</Text>
        <Text variant="hero" numberOfLines={2} accessibilityRole="header">
          {routine.name}
        </Text>
        <View style={styles.about}>
          <View style={styles.figure}>
            <RoutineFigure zones={zones} height={148} />
          </View>
          <View style={styles.facts}>
            <Text>{t('routines.exercises', { count: routine.exercises.length })}</Text>
            <Text>{t('today.about', { n: minutes })}</Text>
            {tired.length ? (
              <Text variant="label" tone="warmup" style={styles.tired}>
                {t('coach.recovery.tiredList', { zones: tired.map((r) => t(`coach.zones.${r.zone}`).toLowerCase()).join(', ') })}
              </Text>
            ) : null}
          </View>
        </View>
      </PressScale>
      <Button label={t('routines.start')} onPress={onStart} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, padding: 20, gap: 20 },
  about: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: Spacing.three },
  figure: { flexDirection: 'row', gap: 4 },
  facts: { flex: 1, gap: Spacing.one },
  tired: { marginTop: Spacing.one },
});
