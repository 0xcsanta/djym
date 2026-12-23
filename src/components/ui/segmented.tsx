import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Spring } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Deux ou trois vues de la même chose : la pastille glisse sous celle qu'on regarde. */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  small,
}: {
  /** `name` : ce que lit le lecteur d'écran quand le texte est une abréviation */
  items: { key: T; label: string; name?: string }[];
  value: T;
  onChange: (key: T) => void;
  /** petit bouton de réglage, à la taille de son texte */
  small?: boolean;
}) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const slot = width / items.length;
  const index = Math.max(0, items.findIndex((it) => it.key === value));
  const at = useSharedValue(index);
  useEffect(() => {
    at.set(withSpring(index, Spring.soft));
  }, [index, at]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: at.get() * slot }] }));
  return (
    <View style={[styles.box, small && styles.smallBox, { backgroundColor: theme.surface }]} accessibilityRole="tablist">
      <View style={styles.row} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {slot ? <Animated.View style={[styles.thumb, { width: slot, backgroundColor: theme.surface2 }, thumb]} /> : null}
        {items.map((it) => (
          <Pressable
            key={it.key}
            onPress={() => onChange(it.key)}
            accessibilityRole="tab"
            accessibilityLabel={it.name}
            aria-selected={it.key === value}
            hitSlop={small ? { top: 10, bottom: 10 } : undefined}
            style={[styles.item, small && styles.smallItem]}>
            <Text variant="label" tone={it.key === value ? 'ink' : 'ink2'} numberOfLines={1} style={[styles.label, items.length > 3 && styles.tight]}>
              {it.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: Radius.pill, padding: 4 },
  row: { flexDirection: 'row' },
  thumb: { position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: Radius.pill },
  item: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 1 },
  smallBox: { alignSelf: 'flex-end', width: 92, padding: 3 },
  smallItem: { height: 26 },
  label: { fontFamily: Fonts.semibold },
  /** quatre onglets doivent tenir sur un écran de 320 points */
  tight: { fontSize: 12.5 },
});
