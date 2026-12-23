import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { GymArt, type GymArtName } from '@/components/ui/gym-art';
import { Grow } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type Stat = { art: GymArtName; value: string; label: string; change?: string; tone?: ThemeColor };

/** Chiffres deux par deux : le dessin, le chiffre, ce que c'est. Pas de fond : ce ne sont pas des boutons. */
export function Stats({ items }: { items: Stat[] }) {
  return (
    <View style={styles.stats}>
      {items.map((it) => (
        <View key={it.label} style={styles.stat} accessible accessibilityLabel={[it.value, it.label, it.change].filter(Boolean).join(', ')}>
          <GymArt name={it.art} size={34} />
          <View style={styles.flex}>
            <Text variant="number" style={styles.value}>
              {it.value}
            </Text>
            <Text variant="caption" tone="ink2">
              {it.label}
            </Text>
            {it.change ? (
              <Text variant="caption" tone={it.tone ?? 'ink2'}>
                {it.change}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

export type Share = { key: string; figure?: ReactNode; label: string; hint?: string; value: string; part: number; color?: string };

/** Parts d'un tout, ou avancée vers un objectif : une ligne chacune, avec sa barre. */
export function Shares({ items }: { items: Share[] }) {
  const theme = useTheme();
  return (
    <View style={styles.shares}>
      {items.map((it) => (
        <View key={it.key} style={styles.share} accessible accessibilityLabel={[it.label, it.hint, it.value].filter(Boolean).join(', ')}>
          {it.figure}
          <View style={styles.shareMain}>
            <View style={styles.shareHead}>
              <Text variant="label" style={styles.strong}>
                {it.label}
              </Text>
              {it.hint ? (
                <Text variant="caption" tone="ink2" style={styles.flex} numberOfLines={1}>
                  {it.hint}
                </Text>
              ) : (
                <View style={styles.flex} />
              )}
              <Text variant="label" style={styles.strong}>
                {it.value}
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
              <Grow axis="width" value={it.part} style={[styles.bar, { backgroundColor: it.color ?? theme.primary }]} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  strong: { fontFamily: Fonts.semibold },
  stats: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.two, rowGap: 20 },
  stat: { flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  value: { fontSize: 18, lineHeight: 23 },
  shares: { gap: Spacing.three },
  share: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shareMain: { flex: 1, minWidth: 0, gap: 6 },
  shareHead: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 5 },
});
