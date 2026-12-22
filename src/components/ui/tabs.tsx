import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Fonts, Spacing, TouchTarget } from '@/constants/theme';

/** Choix de ce qu'on regarde, en texte simple : l'actif en clair, les autres en gris. */
export function TextTabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {items.map((it) => (
        <Pressable
          key={it.key}
          onPress={() => onChange(it.key)}
          accessibilityRole="tab"
          aria-selected={it.key === value}
          style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}>
          <Text variant="label" tone={it.key === value ? 'ink' : 'ink2'} style={styles.label}>
            {it.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four },
  item: { minHeight: TouchTarget, justifyContent: 'center' },
  label: { fontFamily: Fonts.semibold, fontSize: 15 },
});
