import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { FoodColors as C } from '@/constants/theme';
import type { Meal } from '@/lib/nutrition';

export type FoodArtName = Meal | 'plan' | 'shopping' | 'fasting' | 'supplements' | 'shaker';

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ART: Record<FoodArtName, ReactNode> = {
  // tartine à l'œuf et café
  breakfast: (
    <>
      <Path d="M8 34C2 22 14 14 32 14C50 14 62 22 56 34V72C56 76 53 78 50 78H14C11 78 8 76 8 72Z" fill={C.crust} />
      <Path d="M14 34C10 25 19 20 32 20C45 20 54 25 50 34V70C50 71.5 49 72.5 47.5 72.5H16.5C15 72.5 14 71.5 14 70Z" fill={C.bread} />
      <Path d="M20 46C18 36 28 31 36 34C46 37 48 45 45 54C42 64 30 66 24 61C19 57 21 52 20 46Z" fill={C.white} />
      <Circle cx={33} cy={48} r={8} fill={C.yolk} />
      <Path d="M82 56C94 54 96 74 81 74" {...line} stroke={C.white} strokeWidth={5} />
      <Path d="M56 48H84V72C84 79 79 84 72 84H68C61 84 56 79 56 72Z" fill={C.white} />
      <Ellipse cx={70} cy={48} rx={14} ry={4} fill={C.coffee} />
      <Path d="M65 38C61 32 69 29 65 22M75 38C71 32 79 29 75 22" {...line} stroke={C.steel} strokeWidth={3} />
    </>
  ),
  // bol de crudités
  lunch: (
    <>
      <Circle cx={30} cy={38} r={14} fill={C.leafDark} />
      <Circle cx={48} cy={28} r={16} fill={C.leaf} />
      <Circle cx={69} cy={36} r={14} fill={C.leafDark} />
      <Circle cx={36} cy={43} r={10} fill={C.tomato} />
      <Path d="M52 48C48 36 56 28 64 30C73 32 75 42 71 50Z" fill={C.white} />
      <Circle cx={63} cy={41} r={6} fill={C.yolk} />
      <Path d="M16 42L30 52" {...line} stroke={C.carrot} strokeWidth={7} />
      <Path d="M8 50H92C92 70 78 84 62 86H38C22 84 8 70 8 50Z" fill={C.bowl} />
      <Path d="M8 50H92C92 53 91.6 56 91 58H9C8.4 56 8 53 8 50Z" fill={C.bowlRim} />
    </>
  ),
  // assiette de poisson, citron et brocoli
  dinner: (
    <>
      <Circle cx={50} cy={50} r={42} fill={C.white} />
      <Circle cx={50} cy={50} r={32} fill={C.plate} />
      <Path d="M24 54C32 38 54 38 64 52L76 43V67L64 58C54 71 32 70 24 54Z" fill={C.salmon} />
      <Path d="M42 45C46 51 46 58 42 64M52 45C56 51 56 58 52 64" {...line} stroke={C.salmonLight} strokeWidth={3} />
      <Circle cx={32} cy={52} r={2.5} fill={C.coffee} />
      <Circle cx={43} cy={31} r={6.5} fill={C.leafDark} />
      <Circle cx={52} cy={28} r={7} fill={C.leaf} />
      <Circle cx={60} cy={33} r={6} fill={C.leafDark} />
      <Path d="M36 74A12 12 0 0 1 58 74Z" fill={C.yolk} />
    </>
  ),
  // pomme
  snack: (
    <>
      <Path d="M50 30C38 20 14 24 14 50C14 72 30 90 42 88C47 87 53 87 58 88C70 90 86 72 86 50C86 24 62 20 50 30Z" fill={C.tomato} />
      <Path d="M27 42C24 48 24 56 27 62" {...line} stroke={C.salmonLight} strokeWidth={5} />
      <Path d="M50 32C49 24 50 18 54 11" {...line} stroke={C.coffee} strokeWidth={5} />
      <Path d="M55 22C58 11 70 8 80 11C78 21 66 27 55 22Z" fill={C.leaf} />
    </>
  ),
  // calendrier
  plan: (
    <>
      <Rect x={12} y={18} width={76} height={70} rx={10} fill={C.white} />
      <Path d="M12 38V28C12 22 16 18 22 18H78C84 18 88 22 88 28V38Z" fill={C.tomato} />
      <Path d="M32 10V25M68 10V25" {...line} stroke={C.steel} strokeWidth={6} />
      {[52, 72].map((y, r) =>
        [30, 50, 70].map((x, i) => (
          <Circle key={`${x}${y}`} cx={x} cy={y} r={7} fill={[C.leaf, C.yolk, C.carrot, C.salmon, C.leafDark, C.plate][r * 3 + i]} />
        )),
      )}
    </>
  ),
  // panier
  shopping: (
    <>
      <G transform="rotate(14 66 34)">
        <Rect x={59} y={8} width={15} height={50} rx={7.5} fill={C.crust} />
        <Path d="M63 22L70 18M63 33L70 29M63 44L70 40" {...line} stroke={C.bread} strokeWidth={3} />
      </G>
      <Path d="M28 26L42 54H30Z" fill={C.carrot} stroke={C.carrot} strokeWidth={8} strokeLinejoin="round" />
      <Path d="M27 22L18 12M28 20L29 7M30 21L39 12" {...line} stroke={C.leaf} strokeWidth={5} />
      <Circle cx={51} cy={45} r={12} fill={C.tomato} />
      <Path d="M10 50H90L82 84C81 88 78 90 74 90H26C22 90 19 88 18 84Z" fill={C.bowl} />
      <Path d="M34 62L37 78M50 62V78M66 62L63 78" {...line} stroke={C.bowlRim} strokeWidth={5} />
    </>
  ),
  // shaker : gobelet gradué, couvercle et bec
  shaker: (
    <>
      <Path d="M22 32H78L71 84C70.4 89 67 92 62 92H38C33 92 29.6 89 29 84Z" fill={C.white} />
      <Path d="M26 50H74L69.5 82C69 86 67 88 63 88H37C33 88 31 86 30.5 82Z" fill={C.crust} />
      <Path d="M26 50C34 45 42 54 50 50C58 46 66 54 74 50L73 57H27Z" fill={C.bread} />
      <Path d="M60 60H68M59 69H67M58 78H66" {...line} stroke={C.white} strokeWidth={3} />
      <Path d="M24 18H76C79 18 81 20 81 23V29C81 32 79 34 76 34H24C21 34 19 32 19 29V23C19 20 21 18 24 18Z" fill={C.bowl} />
      <Path d="M19 27H81V29C81 32 79 34 76 34H24C21 34 19 32 19 29Z" fill={C.bowlRim} />
      <Rect x={54} y={6} width={18} height={14} rx={4} fill={C.bowlRim} />
    </>
  ),
  // pot, dosette et gélule
  supplements: (
    <>
      <Rect x={16} y={8} width={46} height={16} rx={5} fill={C.bowl} />
      <Path d="M14 30C14 26 17 24 21 24H57C61 24 64 26 64 30V80C64 85 61 88 56 88H22C17 88 14 85 14 80Z" fill={C.white} />
      <Rect x={14} y={42} width={50} height={26} fill={C.yolk} />
      <Path d="M41 45L31 57H38L36 65L47 53H40Z" fill={C.coffee} />
      <G transform="rotate(-38 74 72)">
        <Rect x={54} y={62} width={40} height={20} rx={10} fill={C.white} />
        <Path d="M74 62H84A10 10 0 0 1 84 82H74Z" fill={C.tomato} />
      </G>
    </>
  ),
  // horloge, avec la plage des repas
  fasting: (
    <>
      <Circle cx={50} cy={50} r={41} fill={C.plate} />
      <Path d="M50 50L50 9A41 41 0 0 1 85.5 70.5Z" fill={C.leaf} />
      <Circle cx={50} cy={50} r={41} {...line} stroke={C.white} strokeWidth={6} />
      <Path d="M50 26V50L66 59" {...line} stroke={C.white} strokeWidth={6} />
    </>
  ),
};

/** Dessin d'un repas ou d'un outil de nutrition. Décoratif : son nom est toujours écrit à côté. */
export function FoodArt({ name, size }: { name: FoodArtName; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {ART[name]}
    </Svg>
  );
}
