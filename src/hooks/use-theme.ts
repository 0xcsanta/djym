import { createContext, useContext } from 'react';

import { Colors, LightColors, type Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** Couleurs imposées à une partie de l'écran, quel que soit le réglage du téléphone (voir AlwaysDark). */
export const ForcedTheme = createContext<Palette | null>(null);

/** Vrai si le téléphone est réglé en clair. */
export function useIsLight(): boolean {
  return useColorScheme() === 'light';
}

/** Couleurs de l'app : claires ou sombres, comme le téléphone. */
export function useTheme(): Palette {
  const forced = useContext(ForcedTheme);
  const light = useIsLight();
  return forced ?? (light ? LightColors : Colors);
}
