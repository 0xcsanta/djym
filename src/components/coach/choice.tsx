import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/ui/text';
import { Fonts, Radius, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { label: string; selected: boolean; disabled?: boolean; role?: 'radio' | 'checkbox' | 'button'; onPress: () => void };

/** Pastille à choisir parmi d'autres. */
export function Choice({ label, selected, disabled, role = 'radio', onPress }: Props) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      aria-checked={role === 'button' ? undefined : selected}
      aria-disabled={!!disabled}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? theme.ink : theme.surface2, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
      ]}>
      <Text variant="label" style={{ color: selected ? theme.bg : theme.ink, fontFamily: Fonts.semibold }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: TouchTarget, paddingHorizontal: 14, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
});
