import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Reading } from '@/lib/morpho-measure';
import type { Level, Trait } from '@/lib/morpho-rules';

const AT: Record<Level, number> = { low: 0.17, mid: 0.5, high: 0.83 };

/** Place du point sur la jauge (0 à 1) : la zone du milieu correspond à « moyen ». */
function spot(level: Level, reading: Reading | undefined): number {
  if (!reading) return AT[level];
  return Math.min(0.96, Math.max(0.04, 0.5 + reading.position * 0.28));
}

/** Une proportion : son nom, son niveau et une jauge court / moyen / long. */
export function TraitRow({
  trait,
  level,
  reading,
  onPress,
}: {
  trait: Trait;
  level: Level | undefined;
  reading?: Reading;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const name = t(`morpho.traits.${trait}.name`);
  const value = level ? t(`morpho.traits.${trait}.levels.${level}`) : t('morpho.profile.unknown');
  const marked = !!level && level !== 'mid';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('morpho.profile.gauge', { name, value })}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
      <View style={styles.body}>
        <View style={styles.head}>
          <Text variant="bodyStrong" style={styles.flex}>
            {name}
          </Text>
          {reading?.unsure ? (
            <Text variant="caption" tone="ink2">
              {t('morpho.profile.unsure')}
            </Text>
          ) : null}
          <View style={[styles.pill, { backgroundColor: marked ? theme.tabActive : theme.surface2 }]}>
            <Text variant="label" style={{ color: marked ? theme.accentText : theme.ink2, fontFamily: Fonts.semibold }}>
              {value}
            </Text>
          </View>
        </View>
        {level ? (
          <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
            <View style={[styles.middle, { backgroundColor: theme.line }]} />
            <View
              style={[
                styles.dot,
                { left: `${spot(level, reading) * 100}%`, backgroundColor: marked ? theme.primary : theme.ink, borderColor: theme.surface },
              ]}
            />
          </View>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: TouchTarget + 8 },
  body: { flex: 1, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.pill },
  track: { height: 6, borderRadius: 3 },
  // 0,6 écart-type de part et d'autre du centre, comme THRESHOLD dans morpho-measure
  middle: { position: 'absolute', left: '33%', width: '34%', height: 6, borderRadius: 3 },
  dot: { position: 'absolute', top: -5, width: 16, height: 16, marginLeft: -8, borderRadius: 8, borderWidth: 3 },
});
