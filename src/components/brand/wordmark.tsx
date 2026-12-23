import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';

/** Le logo et le nom : une coche qui soulève un haltère. */
export function Wordmark() {
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="djym">
      <Image source={require('@/assets/images/logo-mark.png')} style={styles.mark} accessible={false} />
      <Text variant="display" style={styles.name}>
        djym
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  mark: { width: 60, height: 60, borderRadius: 15 },
  name: { fontSize: 44, lineHeight: 48 },
});
