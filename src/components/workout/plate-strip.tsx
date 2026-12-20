import { StyleSheet, View } from 'react-native';

import { Plates } from '@/constants/theme';
import { platesPerSide, type PlateSize } from '@/lib/workout-math';

/** Couleur, épaisseur et hauteur de chaque disque, à l'échelle. */
const LOOK: Record<PlateSize, { color: string; w: number; h: number }> = {
  25: { color: Plates.p25, w: 5, h: 14 },
  20: { color: Plates.p20, w: 4.5, h: 14 },
  15: { color: Plates.p15, w: 4, h: 14 },
  10: { color: Plates.p10, w: 3.5, h: 14 },
  5: { color: Plates.p5, w: 3, h: 10 },
  2.5: { color: Plates.steel, w: 2.5, h: 8 },
  1.25: { color: Plates.steel, w: 2, h: 6 },
};

/** La barre chargée vue de côté, sous la charge : on voit d'un coup d'œil quels disques mettre. */
export function PlateStrip({ kg }: { kg: number }) {
  const plates = platesPerSide(kg);
  if (!plates.length) return null;
  return (
    <View style={styles.row} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={styles.bar} />
      {plates.map((p, i) => (
        <View
          key={i}
          style={[
            styles.plate,
            { width: LOOK[p].w, height: LOOK[p].h, backgroundColor: LOOK[p].color },
            p === 5 && styles.white,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 1.5, height: 14 },
  bar: { width: 10, height: 3, borderRadius: 1, backgroundColor: Plates.steel, marginRight: 1 },
  plate: { borderRadius: 1.5 },
  white: { borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.35)' },
});
