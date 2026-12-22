import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Conteneur d'écran : fond uni du thème. */
export function Screen({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <View style={[styles.screen, { backgroundColor: theme.bg }]}>{children}</View>;
}

type CardProps = ViewProps & { style?: StyleProp<ViewStyle>; children?: ReactNode };

/**
 * Bloc plein. À réserver à ce qu'on manipule ou à ce qui doit ressortir (série en cours, accord à donner) :
 * tout le reste se range en lignes (voir list.tsx), sans carte.
 */
export function Card({ style, children, ...rest }: CardProps) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  card: { borderRadius: Radius.lg, padding: Spacing.three, gap: 12 },
});
