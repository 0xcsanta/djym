import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isIosStandalone } from '@/components/ui/web-safe-area';
import { Colors, Radius } from '@/constants/theme';
import { useIsLight, useTheme } from '@/hooks/use-theme';

const R = Radius.lg;

/**
 * Bande pleine derrière l'heure et la batterie : ce qui défile disparaît net dessous.
 *
 * App installée sur iPhone : depuis iOS 26.1, le système pose un flou en haut de la page, sauf s'il y trouve
 * une bande « position: fixed » d'une couleur pleine, sur toute la largeur, sans bordure ni transparence.
 * Ne pas la remplacer par un dégradé ou un cadre : le flou reviendrait.
 * iOS y écrit toujours en blanc : elle reste donc noire en clair, et la page commence dessous avec des coins arrondis.
 */
export function StatusBand() {
  const { top } = useSafeAreaInsets();
  const theme = useTheme();
  const light = useIsLight();
  if (!top) return null;
  const color = isIosStandalone() ? Colors.bg : theme.bg;
  const corner = (side: 'left' | 'right'): CSSProperties => ({
    ...fixed,
    top,
    [side]: 0,
    width: R,
    height: R,
    background: `radial-gradient(circle at ${side === 'left' ? '100%' : '0'} 100%, transparent ${R - 0.5}px, ${color} ${R}px)`,
  });
  // directement dans la page, au-dessus des panneaux et des fenêtres plein écran
  return createPortal(
    <>
      <div data-status-band="" style={{ ...fixed, top: 0, left: 0, right: 0, height: top, backgroundColor: color }} />
      {light && color !== theme.bg ? (
        <>
          <div style={corner('left')} />
          <div style={corner('right')} />
        </>
      ) : null}
    </>,
    document.body,
  );
}

const fixed: CSSProperties = { position: 'fixed', zIndex: 100000, pointerEvents: 'none' };
