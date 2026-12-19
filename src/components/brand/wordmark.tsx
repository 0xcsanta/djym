import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Plates } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Logo provisoire : le nom en Archivo élargi et une barre chargée (25 + 20 + 15 + 10). */
export function Wordmark() {
  const theme = useTheme();
  const discs: [string, number, number][] = [
    [Plates.p25, 7, 30],
    [Plates.p20, 6, 30],
    [Plates.p15, 5, 30],
    [Plates.p10, 4.5, 30],
  ];
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="djym">
      <Text variant="display" style={styles.name}>
        djym
      </Text>
      <View style={styles.bar} importantForAccessibility="no-hide-descendants">
        <View style={[styles.sleeve, { backgroundColor: theme.ink2 }]} />
        {discs.map(([color, w, h], i) => (
          <View key={i} style={{ width: w, height: h, borderRadius: 2, backgroundColor: color }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 44, lineHeight: 48 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  sleeve: { width: 18, height: 5, borderRadius: 2, marginRight: 2 },
});
