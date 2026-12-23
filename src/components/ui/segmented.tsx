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
}: {
  items: { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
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
    <View style={[styles.box, { backgroundColor: theme.surface }]} accessibilityRole="tablist">
      <View style={styles.row} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {slot ? <Animated.View style={[styles.thumb, { width: slot, backgroundColor: theme.surface2 }, thumb]} /> : null}
        {items.map((it) => (
          <Pressable
            key={it.key}
            onPress={() => onChange(it.key)}
            accessibilityRole="tab"
            aria-selected={it.key === value}
            style={styles.item}>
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
  label: { fontFamily: Fonts.semibold },
  /** quatre onglets doivent tenir sur un écran de 320 points */
  tight: { fontSize: 12.5 },
});
