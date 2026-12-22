import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/ui/text';
import { Fonts, Radius, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Pastille à choisir parmi d'autres. */
export function Choice({ label, selected, disabled, onPress }: { label: string; selected: boolean; disabled?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !!disabled }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? theme.primary : theme.surface2, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
      ]}>
      <Text variant="label" style={{ color: selected ? theme.onPrimary : theme.ink, fontFamily: selected ? Fonts.bold : Fonts.semibold }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: TouchTarget, paddingHorizontal: 14, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
});
