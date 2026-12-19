import { StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { Fonts, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'label' | 'caption' | 'number';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  tone?: ThemeColor;
};

/** Texte djym : toujours passer par ce composant pour garder la typo cohérente. */
export function Text({ variant = 'body', tone = 'ink', style, ...rest }: TextProps) {
  const theme = useTheme();
  return <RNText style={[styles[variant], { color: theme[tone] }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  display: { fontFamily: Fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: -0.3 },
  title: { fontFamily: Fonts.display, fontSize: 26, lineHeight: 30 },
  heading: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 18 },
  number: { fontFamily: Fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ['tabular-nums'] },
});
