import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Radius } from '@/constants/theme';

type Props = {
  urls: string[];
  label: string;
  /** false : première image fixe (vignettes) */
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Mini-animation d'un exercice : les deux positions (départ, effort) en alternance.
 * Les dessins sont noir sur blanc : la carte reste blanche, même en mode sombre.
 * Si l'utilisateur a demandé moins d'animations dans ses réglages, on montre la position d'effort, fixe.
 */
export function ExerciseAnimation({ urls, label, animate = true, style }: Props) {
  const reduceMotion = useReducedMotion();
  const moving = animate && !reduceMotion && urls.length > 1;
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!moving) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % urls.length), 900);
    return () => clearInterval(id);
  }, [moving, urls.length]);

  if (!urls.length) return null;
  const shown = moving ? frame : animate ? urls.length - 1 : 0;

  return (
    <View
      style={[styles.card, style]}
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label || undefined}
      importantForAccessibility={label ? 'auto' : 'no-hide-descendants'}>
      {urls.map((uri, i) => (
        <Image
          key={uri}
          source={{ uri }}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={0}
          style={[StyleSheet.absoluteFill, styles.image, { opacity: i === shown ? 1 : 0 }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: Radius.md, overflow: 'hidden' },
  image: { margin: 6 },
});
