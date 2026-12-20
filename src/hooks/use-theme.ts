import { Themes } from '@/constants/theme';
import { usePrefs } from '@/lib/prefs';

/** Couleurs du thème choisi dans Profil > Thème (Nuit bleue par défaut). */
export function useTheme() {
  const name = usePrefs((s) => s.theme);
  return Themes[name] ?? Themes.nuit;
}
