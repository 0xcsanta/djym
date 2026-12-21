import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Case à cocher avec son texte (qui peut contenir des liens). */
export function Checkbox({
  checked,
  onChange,
  children,
  error,
  accessibilityLabel,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  error?: boolean;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onChange(!checked)}
        hitSlop={10}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.box,
          {
            borderColor: error ? theme.danger : checked ? theme.primary : theme.ink2,
            backgroundColor: checked ? theme.primary : 'transparent',
          },
        ]}>
        {checked ? <Ionicons name="checkmark" size={18} color={theme.onPrimary} /> : null}
      </Pressable>
      <View style={styles.text}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two, minHeight: TouchTarget - 8 },
  box: {
    width: 26,
    height: 26,
    borderRadius: Radius.sm - 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  text: { flex: 1 },
});
