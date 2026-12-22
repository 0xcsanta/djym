import { StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { Fonts, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextVariant = 'hero' | 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'label' | 'caption' | 'number';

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
  /** une seule fois par écran : le nom de la séance, le chiffre du jour */
  hero: { fontFamily: Fonts.display, fontSize: 44, lineHeight: 48, letterSpacing: -0.6 },
  display: { fontFamily: Fonts.display, fontSize: 25, lineHeight: 30 },
  title: { fontFamily: Fonts.display, fontSize: 21, lineHeight: 26 },
  heading: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 18 },
  number: { fontFamily: Fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ['tabular-nums'] },
});
