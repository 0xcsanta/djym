/**
 * Effet « verre » : halo de couleur derrière l'écran, cartes translucides floutées et lueurs néon.
 * Le flou (backdrop-filter) n'existe que sur le web (la PWA) ; ailleurs la carte reste translucide.
 */
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

const BLUR: ViewStyle | null =
  Platform.OS === 'web' ? ({ backdropFilter: 'blur(24px) saturate(160%)' } as ViewStyle) : null;

/** Lueur autour d'un élément plein en couleur d'accent (bouton, rond validé…). */
export function useGlow(radius = 28): ViewStyle {
  const theme = useTheme();
  return { boxShadow: `0 0 ${radius}px ${theme.glow}` };
}

/** Halo fixe en haut de l'écran, à placer en premier enfant d'un conteneur plein écran. */
export function ScreenGlow() {
  const theme = useTheme();
  // le halo part du bas de la barre d'état : sous l'heure, il serait caché par le bandeau plein
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.glow, { top }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="halo" cx="28%" cy="0%" rx="85%" ry="75%" fx="28%" fy="0%">
            <Stop offset="0" stopColor={theme.primary} stopOpacity={0.2} />
            <Stop offset="0.55" stopColor={theme.primary} stopOpacity={0.06} />
            <Stop offset="1" stopColor={theme.primary} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="halo2" cx="100%" cy="70%" rx="60%" ry="45%" fx="100%" fy="70%">
            <Stop offset="0" stopColor={theme.primary} stopOpacity={0.08} />
            <Stop offset="1" stopColor={theme.primary} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#halo)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#halo2)" />
      </Svg>
    </View>
  );
}

/** Conteneur d'écran : fond du thème + halo. */
export function GlassScreen({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      {children}
    </View>
  );
}

type CardProps = ViewProps & { style?: StyleProp<ViewStyle>; children?: ReactNode };

/** Carte en verre (remplace les cartes pleines sur les écrans principaux). */
export function GlassCard({ style, children, ...rest }: CardProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.glass, borderColor: theme.glassLine, borderTopColor: theme.glassEdge },
        BLUR,
        style,
      ]}
      {...rest}>
      {children}
    </View>
  );
}

export const glassBlur = BLUR;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  glow: { position: 'absolute', left: 0, right: 0, height: 560 },
  card: { borderWidth: 1, borderRadius: 26, padding: 18, gap: 16 },
});
