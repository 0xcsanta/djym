import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Grow } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber } from '@/lib/workout-math';

type Props = {
  /** du plus travaillé au moins travaillé ; `before` : séries de la période comparée */
  muscles: { muscle: string; label?: string; sets: number; before?: number }[];
  /** lignes affichées au plus */
  limit?: number;
};

/** Séries de travail par muscle, en barres. Avec `before`, l'écart est écrit à côté. */
export function MuscleBars({ muscles, limit = 8 }: Props) {
  const { t, i18n } = useTranslation();
  const fmt = (v: number) => formatNumber(v, i18n.language, 1);
  const theme = useTheme();
  return muscles.slice(0, limit).map((m) => {
    const diff = m.before === undefined ? null : Math.round((m.sets - m.before) * 10) / 10;
    return (
      <View key={m.muscle} style={styles.row}>
        <Text variant="label" style={[styles.name, !!m.label && styles.wide]} numberOfLines={m.label ? 2 : 1}>
          {m.label ?? t(`muscles.${m.muscle}`)}
        </Text>
        <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
          <Grow axis="width" value={m.sets / muscles[0].sets} style={[styles.bar, { backgroundColor: theme.primary }]} />
        </View>
        <Text variant="label" style={styles.count}>
          {fmt(m.sets)}
        </Text>
        {diff !== null ? (
          <Text variant="caption" tone={diff > 0 ? 'okText' : 'ink2'} style={styles.diff}>
            {diff > 0 ? `+${fmt(diff)}` : diff < 0 ? `−${fmt(-diff)}` : '='}
          </Text>
        ) : null}
      </View>
    );
  });
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  name: { width: 104 },
  wide: { width: 112 },
  track: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 5 },
  count: { width: 34, textAlign: 'right', fontFamily: Fonts.semibold },
  diff: { width: 36, textAlign: 'right' },
});
