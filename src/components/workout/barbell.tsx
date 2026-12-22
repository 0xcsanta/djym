import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { Plates } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PlateSize } from '@/lib/workout-math';

/** Disques de compétition : couleur, épaisseur et diamètre, à l'échelle entre eux. */
const LOOK: Record<PlateSize, { color: string; w: number; h: number }> = {
  25: { color: Plates.p25, w: 19, h: 112 },
  20: { color: Plates.p20, w: 17, h: 112 },
  15: { color: Plates.p15, w: 15, h: 96 },
  10: { color: Plates.p10, w: 12, h: 78 },
  5: { color: Plates.p5, w: 10, h: 58 },
  2.5: { color: Plates.steel, w: 8, h: 46 },
  1.25: { color: Plates.steel, w: 7, h: 36 },
};

const WIDTH = 324;
const HEIGHT = 116;
/** demi-largeur du manche, entre les deux bagues */
const GRIP = 58;
const COLLAR = 6;
const GAP = 3;
/** place pour les disques, de chaque côté */
const SLEEVE = WIDTH / 2 - GRIP - COLLAR - 8;

type Props = {
  /** disques chargés d'un côté, de l'intérieur vers l'extérieur */
  plates: PlateSize[];
  /** disques à venir, dessinés vides */
  ghosts?: PlateSize[];
  /** 1 = pleine taille (accueil) */
  scale?: number;
  label?: string;
};

/**
 * La barre vue de face, chargée des deux côtés. C'est la signature de djym : sur l'accueil, un disque
 * par séance faite ; pendant une série, les disques à mettre pour la charge notée.
 */
export function Barbell({ plates, ghosts = [], scale = 1, label }: Props) {
  const theme = useTheme();
  const all = [...plates.map((kg) => ({ kg, ghost: false })), ...ghosts.map((kg) => ({ kg, ghost: true }))];
  const need = all.reduce((sum, p) => sum + LOOK[p.kg].w + GAP, 0);
  const squeeze = need > SLEEVE ? SLEEVE / need : 1; // barre très chargée : disques plus fins
  const mid = WIDTH / 2;
  const cy = HEIGHT / 2;

  let offset = GRIP + COLLAR + 2;
  const drawn = all.map(({ kg, ghost }) => {
    const { color, h } = LOOK[kg];
    const w = LOOK[kg].w * squeeze;
    const at = offset;
    offset += w + GAP * squeeze;
    return { color, w, h, at, ghost };
  });

  return (
    <View
      style={[styles.wrap, { height: HEIGHT * scale }]}
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'auto' : 'no-hide-descendants'}>
      {/* la barre traverse tout l'écran, quelle que soit sa largeur */}
      <View style={[styles.bar, { height: 7 * scale, top: (HEIGHT / 2 - 3.5) * scale, backgroundColor: Plates.steel }]} />
      <Svg width={WIDTH * scale} height={HEIGHT * scale} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        {/* manche plus fin et plus sombre que les bouts de la barre */}
        <Rect x={mid - GRIP} y={cy - 4} width={GRIP * 2} height={8} fill={theme.bg} />
        <Rect x={mid - GRIP} y={cy - 2.5} width={GRIP * 2} height={5} fill="#6F767E" />
        {[-1, 1].map((side) => (
          <Rect key={side} x={side < 0 ? mid - GRIP - COLLAR : mid + GRIP} y={cy - 9} width={COLLAR} height={18} rx={2} fill="#B4BAC1" />
        ))}
        {drawn.flatMap((p, i) =>
          [-1, 1].map((side) => (
            <Rect
              key={`${i}${side}`}
              x={(side < 0 ? mid - p.at - p.w : mid + p.at) + 0.75}
              y={cy - p.h / 2 + 0.75}
              width={Math.max(1, p.w - 1.5)}
              height={p.h - 1.5}
              rx={3.5}
              fill={p.ghost ? theme.bg : p.color}
              stroke={p.ghost ? theme.ghost : p.color}
              strokeWidth={1.5}
            />
          )),
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  bar: { position: 'absolute', left: 0, right: 0 },
});
