import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  /** Texte secondaire à droite du libellé, par ex. « Bientôt » */
  badge?: string;
};

export function Button({ label, onPress, variant = 'primary', loading, disabled, icon, badge }: Props) {
  const theme = useTheme();
  const inactive = disabled || loading;
  const bg = { primary: theme.primary, secondary: theme.surface2, ghost: 'transparent', danger: theme.danger }[variant];
  const fg = { primary: theme.onPrimary, secondary: theme.ink, ghost: theme.accentText, danger: theme.bg }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'ghost' ? styles.ghost : styles.filled,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.82 : 1 },
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text variant="bodyStrong" style={{ color: fg, fontFamily: Fonts.bold }}>
            {label}
          </Text>
          {badge ? (
            <View style={[styles.badge, { backgroundColor: theme.bg }]}>
              <Text variant="caption" tone="ink2">
                {badge}
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: TouchTarget, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  filled: { minHeight: 52, paddingHorizontal: Spacing.four },
  ghost: { paddingHorizontal: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  badge: { paddingHorizontal: Spacing.two, paddingVertical: 2, borderRadius: Radius.pill },
});
