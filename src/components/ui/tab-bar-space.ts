import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Hauteur de la barre d'onglets flottante (pilule en verre). */
export const TAB_BAR_HEIGHT = 64;

/** Écart entre la pilule et le bas de l'écran. */
export function useTabBarOffset(): number {
  return Math.max(useSafeAreaInsets().bottom, 12);
}

/** Marge à laisser sous le contenu des onglets pour qu'il ne passe pas sous la pilule. */
export function useTabBarSpace(): number {
  return TAB_BAR_HEIGHT + useTabBarOffset() + 24;
}
