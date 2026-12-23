import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BODY_BACK, BODY_FRONT } from '@/constants/body-map';
import { chargeColor, heatColor } from '@/lib/heat';
import type { BodyMode, Heat } from '@/lib/body-scene';
import type { Zone } from '@/lib/zones';

/** Morceaux du dessin et zone qu'ils représentent, le plus précis d'abord. */
const FRONT: [string, Zone][] = [
  ['chest', 'chest'], ['deltoids', 'front_shoulder'], ['biceps', 'biceps'], ['triceps', 'triceps'], ['forearm', 'forearms'], ['abs', 'abs'],
  ['obliques', 'abs'], ['quadriceps', 'quadriceps'], ['adductors', 'adductors'], ['trapezius', 'traps'], ['calves', 'calves'],
];
const BACK: [string, Zone][] = [
  ['trapezius', 'traps'], ['upper-back', 'back'], ['lower-back', 'lower_back'], ['deltoids', 'rear_shoulder'], ['triceps', 'triceps'],
  ['forearm', 'forearms'], ['gluteal.0', 'abductors'], ['gluteal', 'glutes'], ['hamstring', 'hamstrings'], ['adductors', 'adductors'], ['calves', 'calves'],
];

const REST = '#D9DAD6';

/** Morceaux du mannequin dessiné, de face puis de dos, avec leur couleur. `x` : début de la vue dans le dessin. */
export function bodyShapes(heat: Heat, color: (v?: number) => string = (v = 0) => heatColor(v)) {
  const side = (parts: Record<string, string>, zones: [string, Zone][], x: number) => ({
    x,
    shapes: Object.entries(parts).map(([key, d]) => {
      const zone = zones.find(([p]) => key === p || key.startsWith(`${p}.`))?.[1];
      return { key, d, fill: zone ? color(heat[zone]) : REST };
    }),
  });
  return [side(BODY_FRONT, FRONT, 54), side(BODY_BACK, BACK, 774)];
}

/** Version dessinée du mannequin, de face et de dos : téléphones sans 3D, et app native. */
export function BodyMap2D({ heat, mode, height, label }: { heat: Heat; mode?: BodyMode; height: number; label: string }) {
  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel={label}>
      {bodyShapes(heat, mode === 'charge' ? (v = 1) => chargeColor(v) : undefined).map(({ x, shapes }) => (
        <Svg key={x} width={(height * 620) / 1400} height={height} viewBox={`${x} 100 620 1400`}>
          {shapes.map(({ key, d, fill }) => (
            <Path key={key} d={d} fill={fill} />
          ))}
        </Svg>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 4 },
});
