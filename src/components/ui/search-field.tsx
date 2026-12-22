import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = Omit<TextInputProps, 'style'> & { value: string; onChangeText: (text: string) => void; placeholder: string };

/** Champ de recherche, avec la croix pour effacer. */
export function SearchField({ value, onChangeText, placeholder, ...rest }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.box, { backgroundColor: theme.input, borderColor: focused ? theme.primary : 'transparent' }]}>
      <Ionicons name="search" size={18} color={theme.ink2} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.ink2}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        accessibilityLabel={placeholder}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[styles.input, { color: theme.ink }]}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('common.clear')}>
          <Ionicons name="close-circle" size={20} color={theme.ink2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: 10, borderWidth: 2, borderRadius: Radius.md, minHeight: 48 },
  input: { flex: 1, minWidth: 0, fontFamily: Fonts.regular, fontSize: 16, paddingVertical: 10, outlineStyle: 'solid', outlineWidth: 0 },
});
