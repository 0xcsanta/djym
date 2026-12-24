import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

/** Bande pleine derrière l'heure et la batterie : ce qui défile disparaît net dessous. (Web : voir status-band.web.tsx) */
export function StatusBand() {
  const { top } = useSafeAreaInsets();
  const theme = useTheme();
  if (!top) return null;
  return <View pointerEvents="none" style={[styles.band, { height: top, backgroundColor: theme.bg }]} />;
}

const styles = StyleSheet.create({
  band: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1000 },
});
