import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GoalSheet } from '@/components/profile/goal-sheet';
import { Section } from '@/components/progress/insights';
import { PressScale } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Barbell } from '@/components/workout/barbell';
import { PagePadding, Spacing } from '@/constants/theme';
import { addDays, statsFor, weekStart, type LoggedWorkout } from '@/lib/feed';
import { usePrefs } from '@/lib/prefs';
import { PLATES } from '@/lib/workout-math';
import { useWorkout } from '@/lib/workout-store';

/** L'objectif de la semaine sur la barre : un disque par séance faite, les autres en attente. */
export function WeekGoal({ workouts, userId, now }: { workouts: LoggedWorkout[]; userId: string | undefined; now: number }) {
  const { t } = useTranslation();
  const pending = useWorkout((s) => s.pending);
  const goal = usePrefs((s) => s.weeklyGoal);
  const unit = usePrefs((s) => s.weightUnit);
  const [open, setOpen] = useState(false);

  // les séances pas encore envoyées comptent déjà sur la barre
  const done = useMemo(() => {
    const monday = weekStart(new Date(now));
    const sent = statsFor(workouts, monday, addDays(monday, 7)).workouts;
    const known = new Set(workouts.map((w) => w.id));
    const waiting = pending.filter(
      (p) => p.userId === userId && !known.has(String(p.payload.id)) && new Date(String(p.payload.started_at)) >= monday,
    );
    return sent + waiting.length;
  }, [workouts, pending, userId, now]);

  const caption = done >= goal ? t('today.weekDone', { count: done }) : t('today.week', { count: done, goal });
  const plates = PLATES[unit];
  const loaded = Math.min(done, plates.length);
  const total = Math.max(loaded, Math.min(goal, plates.length));

  return (
    <Section title={t('today.goalTitle')}>
      <PressScale
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={caption}
        accessibilityHint={t('today.goalHint')}
        style={styles.week}>
        <Barbell plates={plates.slice(0, loaded)} ghosts={plates.slice(loaded, total)} unit={unit} />
        <View>
          <Text tone={done >= goal ? 'okText' : 'ink2'} style={styles.center}>
            {caption}
          </Text>
          <Text tone="accentText" style={styles.center}>
            {t('today.goalHint')}
          </Text>
        </View>
      </PressScale>
      <GoalSheet visible={open} onClose={() => setOpen(false)} />
    </Section>
  );
}

const styles = StyleSheet.create({
  // la barre traverse tout l'écran
  week: { marginHorizontal: -PagePadding, paddingVertical: Spacing.two, gap: Spacing.three },
  center: { textAlign: 'center' },
});
