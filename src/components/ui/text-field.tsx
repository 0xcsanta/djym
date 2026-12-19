import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
  /** Champ mot de passe avec bouton Afficher / Masquer */
  password?: boolean;
};

export function TextField({ label, error, hint, password, style, ...rest }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const borderColor = error ? theme.danger : focused ? theme.primary : 'transparent';

  return (
    <View style={styles.wrap}>
      <Text variant="label" tone="ink2" nativeID={`${label}-label`}>
        {label}
      </Text>
      <View style={[styles.box, { backgroundColor: theme.input, borderColor }]}>
        <TextInput
          accessibilityLabel={label}
          accessibilityLabelledBy={`${label}-label`}
          placeholderTextColor={theme.ink2}
          secureTextEntry={password && !visible}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.input, { color: theme.ink }, style]}
          {...rest}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setVisible((v) => !v)}
            hitSlop={8}
            style={styles.toggle}>
            <Text variant="label" tone="accentText">
              {visible ? t('auth.hide') : t('auth.show')}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="ink2">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.one + 2 },
  box: { flexDirection: 'row', alignItems: 'center', borderRadius: Radius.md, borderWidth: 2, minHeight: 52 },
  input: { flex: 1, fontFamily: Fonts.regular, fontSize: 16, paddingHorizontal: 14, paddingVertical: 12 },
  toggle: { paddingHorizontal: 14, minHeight: 44, justifyContent: 'center' },
});
