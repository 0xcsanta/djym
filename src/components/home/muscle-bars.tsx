import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Grow } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  /** du plus travaillé au moins travaillé ; `before` : séries de la période comparée */
  muscles: { muscle: string; sets: number; before?: number }[];
};

/** Séries de travail par muscle, en barres. Avec `before`, l'écart est écrit à côté. */
export function MuscleBars({ muscles }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  return muscles.slice(0, 8).map((m) => {
    const diff = m.before === undefined ? null : m.sets - m.before;
    return (
      <View key={m.muscle} style={styles.row}>
        <Text variant="label" style={styles.name} numberOfLines={1}>
          {t(`muscles.${m.muscle}`)}
        </Text>
        <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
          <Grow axis="width" value={m.sets / muscles[0].sets} style={[styles.bar, { backgroundColor: theme.primary }]} />
        </View>
        <Text variant="label" style={styles.count}>
          {m.sets}
        </Text>
        {diff !== null ? (
          <Text variant="caption" tone={diff > 0 ? 'okText' : 'ink2'} style={styles.diff}>
            {diff > 0 ? `+${diff}` : diff < 0 ? `−${-diff}` : '='}
          </Text>
        ) : null}
      </View>
    );
  });
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  name: { width: 104 },
  track: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 5 },
  count: { width: 28, textAlign: 'right', fontFamily: Fonts.semibold },
  diff: { width: 30, textAlign: 'right' },
});
