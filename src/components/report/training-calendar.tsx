import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { LoggedWorkout } from '@/lib/feed';
import type { CalendarDay } from '@/lib/report-details';

/** Jours d'entraînement de la semaine ou du mois. Toucher un jour en couleur ouvre sa séance. */
export function TrainingCalendar({ weeks, lang, onOpen }: { weeks: CalendarDay[][]; lang: string; onOpen: (w: LoggedWorkout) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const letter = new Intl.DateTimeFormat(lang, { weekday: 'narrow' });
  const full = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <View style={styles.grid}>
      <View style={styles.week}>
        {weeks[0].map((d) => (
          <Text key={d.date.getTime()} variant="caption" tone="ink2" style={styles.letter}>
            {letter.format(d.date)}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0].date.getTime()} style={styles.week}>
          {week.map((d) => {
            const day = d.date.getDate();
            const first = d.workouts[0];
            if (!d.inside) return <View key={d.date.getTime()} style={styles.cell} />;
            if (!first)
              return (
                <View key={d.date.getTime()} style={[styles.cell, { backgroundColor: theme.surface }, d.future && styles.future]}>
                  <Text variant="label" tone="ink2">
                    {day}
                  </Text>
                </View>
              );
            return (
              <Pressable
                key={d.date.getTime()}
                onPress={() => onOpen(first)}
                accessibilityRole="button"
                accessibilityLabel={`${full.format(d.date)}, ${t('progress.workouts', { count: d.workouts.length })}`}
                style={({ pressed }) => [styles.cell, { backgroundColor: theme.primary, opacity: pressed ? 0.7 : 1 }]}>
                <Text variant="label" tone="onPrimary" style={styles.strong}>
                  {day}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 6 },
  week: { flexDirection: 'row', gap: 6 },
  letter: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, height: 44, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  future: { opacity: 0.45 },
  strong: { fontFamily: Fonts.bold },
});
