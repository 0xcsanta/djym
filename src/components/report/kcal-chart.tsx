import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Grow } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/hooks/use-theme';
import type { Targets } from '@/lib/nutrition';
import type { FoodReport } from '@/lib/report-health';
import { formatNumber } from '@/lib/workout-math';

const HEIGHT = 150;
/** au-delà, les jours sont trop serrés pour écrire leur initiale */
const LETTERS = 7;

/** Calories de chaque jour. La bande verte est l'objectif, une barre verte est tombée dedans. */
export function KcalChart({ days, target, today, lang }: { days: FoodReport['days']; target: Targets | null; today: string; lang: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const top = Math.max(target ? target.high * 1.15 : 0, ...days.map((d) => (d.totals?.kcal ?? 0) * 1.05), 1);
  const at = (day: string) => new Date(`${day}T12:00:00`);
  const fmt = (options: Intl.DateTimeFormatOptions, day: string) => new Intl.DateTimeFormat(lang, options).format(at(day));
  const color = (day: string, kcal: number) => {
    if (!target) return theme.primary;
    const v = Math.round(kcal);
    if (v >= target.low && v <= target.high) return theme.ok;
    return day === today ? theme.surface2 : theme.ghost;
  };
  const label = days
    .flatMap((d) => (d.totals ? [`${fmt({ day: 'numeric', month: 'long' }, d.day)} ${t('nutrition.kcal', { n: formatNumber(Math.round(d.totals.kcal), lang) })}`] : []))
    .join(', ');
  return (
    <View accessible accessibilityLabel={label}>
      <View style={styles.plot}>
        {target ? (
          <View
            style={[
              styles.band,
              { backgroundColor: theme.doneRow, bottom: `${(target.low / top) * 100}%`, height: `${((target.high - target.low) / top) * 100}%` },
            ]}
          />
        ) : null}
        {days.map((d, i) => (
          <View key={d.day} style={[styles.slot, days.length > LETTERS && styles.tight]}>
            {d.totals ? (
              <Grow axis="height" value={d.totals.kcal / top} min={3} delay={i * 12} style={[styles.bar, { backgroundColor: color(d.day, d.totals.kcal) }]} />
            ) : (
              <View style={[styles.none, { backgroundColor: theme.surface2 }]} />
            )}
          </View>
        ))}
      </View>
      {days.length <= LETTERS ? (
        <View style={styles.axis}>
          {days.map((d) => (
            <Text key={d.day} variant="caption" tone="ink2" style={styles.letter}>
              {fmt({ weekday: 'narrow' }, d.day)}
            </Text>
          ))}
        </View>
      ) : (
        <View style={[styles.axis, styles.ends]}>
          {[days[0], days[days.length - 1]].map((d) => (
            <Text key={d.day} variant="caption" tone="ink2">
              {fmt({ day: 'numeric', month: 'short' }, d.day)}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { flexDirection: 'row', height: HEIGHT },
  band: { position: 'absolute', left: 0, right: 0, borderRadius: 4 },
  slot: { flex: 1, maxWidth: 64, justifyContent: 'flex-end', paddingHorizontal: 5 },
  tight: { paddingHorizontal: 1.5 },
  bar: { borderRadius: 4 },
  none: { height: 3, borderRadius: 2 },
  axis: { flexDirection: 'row', paddingTop: 6 },
  ends: { justifyContent: 'space-between' },
  letter: { flex: 1, maxWidth: 64, textAlign: 'center' },
});
