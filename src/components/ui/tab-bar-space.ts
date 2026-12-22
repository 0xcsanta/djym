import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';

/** Hauteur de la barre d'onglets, sans la marge du bas de l'iPhone. */
export const TAB_BAR_HEIGHT = 56;

/** Marge sous les libellés : la barre de geste de l'iPhone, ou un petit écart. */
export function useTabBarInset(): number {
  // l'iPhone réserve 34 px : un peu moins suffit pour ne pas gêner le geste
  return Math.max(useSafeAreaInsets().bottom - 10, 6);
}

/** Marge à laisser sous le contenu des onglets pour qu'il ne passe pas sous la barre. */
export function useTabBarSpace(): number {
  return TAB_BAR_HEIGHT + useTabBarInset() + Spacing.four;
}
