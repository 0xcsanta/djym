import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Radius } from '@/constants/theme';
import { useIsLight, useTheme } from '@/hooks/use-theme';
import { isLineDrawing } from '@/lib/exercises';

type Props = {
  urls: string[];
  label: string;
  /** false : première image fixe (vignettes) */
  animate?: boolean;
  /** backgroundColor à préciser si le dessin est posé sur autre chose que le fond de la page */
  style?: StyleProp<ViewStyle>;
};

/** Dessin au trait, noir sur blanc. Web : posé sur le fond de la page, en clair si l'app est sombre. Ailleurs, la carte reste blanche. */
const INVERT = Platform.OS === 'web';
const inverted = { filter: 'invert(1)', mixBlendMode: 'screen' } as unknown as ImageStyle;
const blended = { mixBlendMode: 'multiply' } as unknown as ImageStyle;

/**
 * Mini-animation d'un exercice : les deux positions (départ, effort) en alternance.
 * Si l'utilisateur a demandé moins d'animations dans ses réglages, on montre la position d'effort, fixe.
 */
export function ExerciseAnimation({ urls, label, animate = true, style }: Props) {
  const theme = useTheme();
  const light = useIsLight();
  const reduceMotion = useReducedMotion();
  const moving = animate && !reduceMotion && urls.length > 1;
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!moving) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % urls.length), 900);
    return () => clearInterval(id);
  }, [moving, urls.length]);

  if (!urls.length) return null;
  // les images de djym sont détourées : elles se posent telles quelles sur n'importe quel fond
  const drawing = isLineDrawing(urls[0]);
  const shown = moving ? frame : animate ? urls.length - 1 : 0;

  return (
    <View
      style={[styles.box, drawing && { backgroundColor: theme.bg }, style, drawing ? !INVERT && styles.white : styles.clear]}
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label || undefined}
      importantForAccessibility={label ? 'auto' : 'no-hide-descendants'}>
      {urls.map((uri, i) => (
        <Image
          key={uri}
          accessibilityLabel=""
          source={{ uri }}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={0}
          style={[StyleSheet.absoluteFill, drawing && (INVERT ? (light ? blended : inverted) : styles.image), { opacity: i === shown ? 1 : 0 }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: Radius.md, overflow: 'hidden' },
  white: { backgroundColor: '#FFFFFF' },
  clear: { backgroundColor: 'transparent' },
  image: { margin: 6 },
});
