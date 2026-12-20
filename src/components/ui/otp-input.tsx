import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  length?: number;
  value: string;
  onChange: (code: string) => void;
  /** Appelé dès que le code est complet */
  onComplete?: (code: string) => void;
  error?: boolean;
  accessibilityLabel: string;
};

/**
 * Un seul champ caché reçoit la saisie ; les cases ne font qu'afficher les chiffres.
 * Ça permet le collage du code et le remplissage automatique (iOS « Depuis Mail », Android).
 */
export function OtpInput({ length = 6, value, onChange, onComplete, error, accessibilityLabel }: Props) {
  const theme = useTheme();
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  const handle = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    onChange(digits);
    if (digits.length === length) onComplete?.(digits);
  };

  return (
    <Pressable onPress={() => ref.current?.focus()} accessible={false}>
      <View style={styles.row}>
        {Array.from({ length }, (_, i) => {
          const active = focused && i === Math.min(value.length, length - 1);
          const borderColor = error ? theme.danger : active ? theme.primary : theme.line;
          return (
            <View key={i} style={[styles.cell, { backgroundColor: theme.input, borderColor }]}>
              <Text variant="number" style={styles.digit}>
                {value[i] ?? ''}
              </Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={handle}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === 'web' ? ('one-time-code' as never) : 'sms-otp'}
        maxLength={length}
        autoFocus
        accessibilityLabel={accessibilityLabel}
        style={styles.hidden}
        caretHidden
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two, justifyContent: 'center' },
  cell: {
    width: 48,
    height: 58,
    borderRadius: Radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: { fontSize: 26, lineHeight: 30 },
  hidden: { position: 'absolute', opacity: 0, width: '100%', height: '100%' },
});
