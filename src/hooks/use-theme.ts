import { createContext, useContext } from 'react';

import { Colors, LightColors, type Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { usePrefs } from '@/lib/prefs';

/** Couleurs imposées à une partie de l'écran, quel que soit le réglage du téléphone (voir AlwaysDark). */
export const ForcedTheme = createContext<Palette | null>(null);

/** Vrai si l'app s'affiche en clair : choix fait dans Réglages, sinon réglage du téléphone. */
export function useIsLight(): boolean {
  const phone = useColorScheme();
  const mode = usePrefs((s) => s.themeMode);
  return (mode === 'auto' ? phone : mode) === 'light';
}

/** Couleurs de l'app : claires ou sombres (voir useIsLight). */
export function useTheme(): Palette {
  const forced = useContext(ForcedTheme);
  const light = useIsLight();
  return forced ?? (light ? LightColors : Colors);
}
