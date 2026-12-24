import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Choix de ce qu'on regarde : des pastilles, l'active pleine. */
export function TextTabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {items.map((it) => (
        <Pressable
          key={it.key}
          onPress={() => onChange(it.key)}
          accessibilityRole="tab"
          aria-selected={it.key === value}
          style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}>
          <View style={[styles.pill, { backgroundColor: it.key === value ? theme.ink : theme.surface2 }]}>
            <Text variant="label" tone={it.key === value ? 'bg' : 'ink'} style={styles.label}>
              {it.label}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.two },
  item: { minHeight: TouchTarget, justifyContent: 'center' },
  pill: { borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
  label: { fontFamily: Fonts.semibold },
});
