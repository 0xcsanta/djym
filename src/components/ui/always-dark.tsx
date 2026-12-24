import type { ReactNode } from 'react';

import { Colors } from '@/constants/theme';
import { ForcedTheme } from '@/hooks/use-theme';

/** Écrans posés sur l'image de la caméra ou sur une photo : toujours sombres, pour rester lisibles. */
export function AlwaysDark({ children }: { children: ReactNode }) {
  return <ForcedTheme.Provider value={Colors}>{children}</ForcedTheme.Provider>;
}
