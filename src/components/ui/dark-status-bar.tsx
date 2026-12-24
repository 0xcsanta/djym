import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isIosStandalone } from '@/components/ui/web-safe-area';
import { Colors, Radius } from '@/constants/theme';
import { useIsLight } from '@/hooks/use-theme';

/** épaisseur du cadre noir : plus que la barre d'état, ses côtés débordent de l'écran */
const BAND = 80;

/**
 * App installée sur iPhone, en clair : iOS écrit toujours l'heure et la batterie en blanc. Elles gardent donc
 * un fond noir, et la page blanche commence dessous avec des coins arrondis. Rien dans les autres cas.
 * À remettre dans les fenêtres qui couvrent tout l'écran.
 */
export function DarkStatusBar() {
  const { top } = useSafeAreaInsets();
  const light = useIsLight();
  if (!light || !top || !isIosStandalone()) return null;
  return (
    <View pointerEvents="none" style={[styles.band, { height: top + Radius.lg }]}>
      <View style={[styles.corners, { top: top - BAND }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  band: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1000, overflow: 'hidden' },
  corners: {
    position: 'absolute',
    left: -BAND,
    right: -BAND,
    height: 400,
    borderWidth: BAND,
    borderColor: Colors.bg,
    borderRadius: BAND + Radius.lg,
  },
});
