/**
 * PWA installée sur iPhone : iOS 26 dessine la page sous l'heure et la barre d'accueil,
 * mais renvoie parfois 0 pour env(safe-area-inset-*) (bugs WebKit 313800, 316008).
 * Les écrans se cachent alors sous l'heure. Dans ce cas seulement, on remplace les marges
 * par celles de l'appareil, estimées d'après la taille de l'écran.
 */
import { useContext, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

function isIosStandalone(): boolean {
  return (
    Platform.OS === 'web' &&
    typeof navigator !== 'undefined' &&
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Hauteur de la barre d'état et de la barre d'accueil, en points, selon la taille de l'écran. */
function estimatedInsets(): { top: number; bottom: number } {
  const short = Math.min(screen.width, screen.height);
  const long = Math.max(screen.width, screen.height);
  if (short >= 744) return { top: 24, bottom: 20 }; // iPad
  if (long <= 736) return { top: 20, bottom: 0 }; // iPhone SE, 8 : bouton d'accueil
  if (long === 874 || long === 956) return { top: 62, bottom: 34 }; // 16 Pro, 16 Pro Max
  if (long === 852 || long === 932 || long >= 912) return { top: 59, bottom: 34 }; // Dynamic Island
  return { top: 47, bottom: 34 }; // encoche
}

export function WebSafeAreaFix({ children }: { children: ReactNode }) {
  const insets = useContext(SafeAreaInsetsContext);
  if (!insets || !isIosStandalone() || (insets.top > 0 && insets.bottom > 0)) return children;
  const guess = estimatedInsets();
  const fixed = {
    ...insets,
    top: insets.top > 0 ? insets.top : guess.top,
    bottom: insets.bottom > 0 ? insets.bottom : guess.bottom,
  };
  return <SafeAreaInsetsContext.Provider value={fixed}>{children}</SafeAreaInsetsContext.Provider>;
}
