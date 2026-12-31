import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { RecipeArt } from '@/constants/meal-recipes';
import { FoodColors as C } from '@/constants/theme';

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Bol vu de côté : ce qui est dedans dépasse au-dessus. */
const bowl = (
  <>
    <Path d="M8 50H92C92 70 78 86 62 88H38C22 86 8 70 8 50Z" fill={C.bowl} />
    <Path d="M8 50H92C92 53 91.6 56 91 58H9C8.4 56 8 53 8 50Z" fill={C.bowlRim} />
  </>
);
const plate = (
  <>
    <Circle cx={50} cy={50} r={43} fill={C.white} />
    <Circle cx={50} cy={50} r={33} fill={C.plate} />
  </>
);

const ART: Record<RecipeArt, ReactNode> = {
  // porridge, rondelles de banane et fruits rouges
  bowl: (
    <>
      <Path d="M14 52C14 34 86 34 86 52Z" fill={C.bread} />
      {[32, 47, 62].map((x, i) => (
        <G key={x}>
          <Circle cx={x} cy={40 - (i % 2) * 5} r={10} fill={C.yolk} />
          <Circle cx={x} cy={40 - (i % 2) * 5} r={6.5} fill={C.white} />
        </G>
      ))}
      <Circle cx={76} cy={43} r={6} fill={C.tomato} />
      {bowl}
    </>
  ),
  // poêle et deux œufs
  eggs: (
    <>
      <Path d="M70 70L92 92" {...line} stroke={C.coffee} strokeWidth={10} />
      <Circle cx={44} cy={44} r={38} fill={C.steel} />
      <Circle cx={44} cy={44} r={31} fill={C.coffee} />
      <Path d="M20 40C20 26 40 24 44 36C48 48 36 58 28 54C21 51 20 47 20 40Z" fill={C.white} />
      <Path d="M42 52C44 40 64 38 67 50C69 62 56 70 48 65C42 62 41 58 42 52Z" fill={C.white} />
      <Circle cx={32} cy={41} r={6.5} fill={C.yolk} />
      <Circle cx={55} cy={53} r={6.5} fill={C.yolk} />
    </>
  ),
  // pile, beurre et sirop
  pancakes: (
    <>
      <Ellipse cx={50} cy={82} rx={44} ry={9} fill={C.plate} />
      {[74, 61, 48].map((y) => (
        <G key={y}>
          <Rect x={16} y={y - 6} width={68} height={14} rx={7} fill={C.crust} />
          <Rect x={16} y={y - 6} width={68} height={8} rx={4} fill={C.bread} />
        </G>
      ))}
      <Path d="M22 41C30 34 70 34 78 41C80 46 74 46 73 52C72 60 64 60 64 52C63 47 56 47 54 47H30C24 47 20 45 22 41Z" fill={C.crust} />
      <Rect x={41} y={26} width={18} height={14} rx={3} fill={C.yolk} />
    </>
  ),
  // tartine garnie
  toast: (
    <>
      <Path d="M16 40C8 26 24 14 50 14C76 14 92 26 84 40V80C84 85 81 88 76 88H24C19 88 16 85 16 80Z" fill={C.crust} />
      <Path d="M24 40C17 30 30 21 50 21C70 21 83 30 76 40V77C76 79.5 74.5 81 72 81H28C25.5 81 24 79.5 24 77Z" fill={C.bread} />
      <Path d="M31 44C31 32 69 32 69 44C70 56 70 72 62 74C50 77 38 76 33 72C29 66 31 56 31 44Z" fill={C.leaf} />
      <Circle cx={43} cy={50} r={8} fill={C.tomato} />
      <Circle cx={58} cy={62} r={8} fill={C.tomato} />
    </>
  ),
  // grand verre et paille
  shake: (
    <>
      <Path d="M58 32L68 6L80 6" {...line} stroke={C.tomato} strokeWidth={6} />
      <Path d="M22 26H78L71 86C70.5 91 67 94 62 94H38C33 94 29.5 91 29 86Z" fill={C.white} />
      <Path d="M26 40H74L69 83C68.6 86 66.5 88 63.5 88H36.5C33.5 88 31.4 86 31 83Z" fill={C.salmonLight} />
      <Ellipse cx={50} cy={40} rx={24} ry={5} fill={C.salmon} />
      <Circle cx={43} cy={58} r={3} fill={C.white} />
      <Circle cx={56} cy={68} r={3} fill={C.white} />
    </>
  ),
  // coupe de fromage blanc
  yogurt: (
    <>
      <Path d="M16 44H84L74 82C73 87 70 90 64 90H36C30 90 27 87 26 82Z" fill={C.bowlRim} />
      <Path d="M12 44C12 26 34 34 40 24C46 14 62 14 64 26C78 24 88 32 88 44Z" fill={C.white} />
      <Circle cx={34} cy={37} r={7} fill={C.tomato} />
      <Circle cx={66} cy={36} r={7} fill={C.bowl} />
      <Circle cx={51} cy={31} r={7} fill={C.tomato} />
    </>
  ),
  // bol de riz, poulet et brocoli
  rice: (
    <>
      <Path d="M14 52C14 24 86 24 86 52Z" fill={C.white} />
      <Path d="M20 48C20 34 32 30 40 36C44 42 42 50 40 54H20Z" fill={C.crust} />
      <Path d="M25 42L34 50M32 37L40 45" {...line} stroke={C.bread} strokeWidth={3} />
      <Circle cx={64} cy={38} r={9} fill={C.leafDark} />
      <Circle cx={74} cy={44} r={9} fill={C.leaf} />
      <Circle cx={52} cy={32} r={4} fill={C.carrot} />
      {bowl}
    </>
  ),
  // assiette de pâtes à la tomate
  pasta: (
    <>
      {plate}
      <Path d="M26 54C26 34 74 34 74 54C74 68 26 68 26 54Z" fill={C.yolk} />
      <Path d="M30 52C36 42 46 62 52 50C58 40 66 60 71 50M32 60C42 66 58 54 68 60" {...line} stroke={C.bread} strokeWidth={4} />
      <Path d="M36 42C40 30 60 30 64 42C66 50 58 48 54 51C48 54 34 52 36 42Z" fill={C.tomato} />
      <Path d="M50 35C50 27 57 24 64 25C63 33 57 37 50 35Z" fill={C.leafDark} />
    </>
  ),
  // tortilla roulée
  wrap: (
    <G transform="rotate(28 50 50)">
      <Circle cx={39} cy={20} r={11} fill={C.leaf} />
      <Circle cx={61} cy={20} r={11} fill={C.leafDark} />
      <Circle cx={50} cy={17} r={9} fill={C.tomato} />
      <Path d="M27 22C40 30 60 30 73 22V82C73 90 66 94 50 94C34 94 27 90 27 82Z" fill={C.bread} />
      <Path d="M27 56C42 64 58 64 73 56V82C73 90 66 94 50 94C34 94 27 90 27 82Z" fill={C.bowlRim} />
      <Circle cx={39} cy={40} r={3} fill={C.crust} />
      <Circle cx={58} cy={46} r={3} fill={C.crust} />
    </G>
  ),
  burger: (
    <>
      <Path d="M12 44C12 22 30 14 50 14C70 14 88 22 88 44Z" fill={C.crust} />
      <Path d="M32 28L36 26M50 23H54M66 30L70 32" {...line} stroke={C.bread} strokeWidth={4} />
      <Path d="M8 50C14 42 20 56 28 50C36 43 42 56 50 50C58 43 64 56 72 50C80 43 86 56 92 50" {...line} stroke={C.leaf} strokeWidth={7} />
      <Rect x={12} y={56} width={76} height={7} rx={3} fill={C.yolk} />
      <Rect x={11} y={62} width={78} height={12} rx={6} fill={C.coffee} />
      <Path d="M12 77H88V80C88 86 83 90 77 90H23C17 90 12 86 12 80Z" fill={C.crust} />
    </>
  ),
  salad: (
    <>
      <Circle cx={28} cy={40} r={14} fill={C.leafDark} />
      <Circle cx={48} cy={30} r={16} fill={C.leaf} />
      <Circle cx={71} cy={38} r={15} fill={C.leafDark} />
      <Circle cx={38} cy={43} r={9} fill={C.tomato} />
      <Circle cx={61} cy={43} r={8} fill={C.yolk} />
      <Rect x={72} y={34} width={12} height={12} rx={2} fill={C.white} />
      {bowl}
    </>
  ),
  // cocotte fumante
  stew: (
    <>
      <Path d="M38 22C34 16 42 13 38 6M54 22C50 16 58 13 54 6" {...line} stroke={C.steel} strokeWidth={4} />
      <Path d="M8 50H18M82 50H92" {...line} stroke={C.tomato} strokeWidth={9} />
      <Path d="M16 40H84V74C84 83 78 88 70 88H30C22 88 16 83 16 74Z" fill={C.tomato} />
      <Ellipse cx={50} cy={40} rx={34} ry={11} fill={C.white} />
      <Ellipse cx={50} cy={40} rx={28} ry={7.5} fill={C.crust} />
      <Circle cx={38} cy={39} r={4.5} fill={C.carrot} />
      <Circle cx={52} cy={42} r={4.5} fill={C.leaf} />
      <Circle cx={64} cy={38} r={4.5} fill={C.carrot} />
    </>
  ),
  // pommes de terre et viande dans l'assiette
  potato: (
    <>
      {plate}
      <Path d="M22 50C22 38 36 32 46 38C54 44 50 60 40 64C30 67 22 60 22 50Z" fill={C.coffee} />
      <Path d="M29 47L40 58M36 42L46 52" {...line} stroke={C.crust} strokeWidth={3} />
      <Ellipse cx={63} cy={39} rx={11} ry={8.5} fill={C.yolk} />
      <Ellipse cx={69} cy={54} rx={11} ry={8.5} fill={C.bread} />
      <Ellipse cx={56} cy={64} rx={11} ry={8.5} fill={C.yolk} />
      <Circle cx={63} cy={28} r={3} fill={C.leafDark} />
      <Circle cx={74} cy={43} r={3} fill={C.leafDark} />
    </>
  ),
  // bol de nouilles et baguettes
  noodles: (
    <>
      <Path d="M60 40L88 6M70 42L96 14" {...line} stroke={C.crust} strokeWidth={5} />
      <Path d="M14 52C14 32 86 32 86 52Z" fill={C.yolk} />
      <Path d="M20 48C26 38 32 52 38 42C44 34 50 52 56 42C62 36 68 52 78 44" {...line} stroke={C.bread} strokeWidth={4} />
      <Circle cx={34} cy={36} r={9} fill={C.white} />
      <Circle cx={34} cy={36} r={4.5} fill={C.carrot} />
      <Circle cx={55} cy={34} r={6} fill={C.leaf} />
      {bowl}
    </>
  ),
  // pavé, riz et haricots
  fish: (
    <>
      {plate}
      <Path d="M23 46C30 32 54 32 62 44L72 36V58L62 51C54 62 30 60 23 46Z" fill={C.salmon} />
      <Path d="M40 40C43 44 43 50 40 54M50 40C53 44 53 50 50 54" {...line} stroke={C.salmonLight} strokeWidth={3} />
      <Circle cx={31} cy={45} r={2.5} fill={C.coffee} />
      <Path d="M34 68L56 72M36 74L60 66" {...line} stroke={C.leafDark} strokeWidth={4} />
      <Path d="M62 72A9 9 0 0 1 78 66Z" fill={C.yolk} />
    </>
  ),
  // plat à four gratiné
  gratin: (
    <>
      <Path d="M4 50H18M82 50H96" {...line} stroke={C.bowl} strokeWidth={9} />
      <Path d="M12 46H88L82 78C81 83 78 86 72 86H28C22 86 19 83 18 78Z" fill={C.bowl} />
      <Path d="M12 48C12 30 24 38 32 30C42 22 52 34 62 28C74 24 88 32 88 48Z" fill={C.yolk} />
      <Path d="M24 42C28 38 34 40 36 43M48 36C53 33 58 36 60 40M70 40C74 38 78 40 79 43" {...line} stroke={C.crust} strokeWidth={5} />
    </>
  ),
  // cookies
  bites: (
    <>
      <Circle cx={62} cy={36} r={27} fill={C.crust} />
      <Circle cx={36} cy={62} r={29} fill={C.bread} />
      {[[28, 52], [44, 50], [34, 68], [49, 66], [22, 67], [62, 24], [75, 34], [70, 48]].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill={C.coffee} />
      ))}
    </>
  ),
  // banane et pomme
  fruit: (
    <>
      <Path d="M20 14C16 48 38 78 78 78C84 78 88 72 84 68C56 66 38 46 32 14C30 8 21 8 20 14Z" fill={C.yolk} />
      <Path d="M20 14C21 8 30 8 32 14L33 18H20Z" fill={C.coffee} />
      <Path d="M66 34C58 28 44 32 44 46C44 60 54 70 61 68C65 67 68 67 71 68C79 70 90 60 90 46C90 32 74 28 66 34Z" fill={C.tomato} />
      <Path d="M67 35C66 29 68 25 71 21" {...line} stroke={C.coffee} strokeWidth={4} />
      <Path d="M71 28C74 20 82 18 89 21C87 28 79 32 71 28Z" fill={C.leaf} />
    </>
  ),
};

/** Dessin d'une recette du catalogue. Décoratif : son nom est toujours écrit à côté. */
export function RecipeFigure({ name, size }: { name: RecipeArt; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {ART[name]}
    </Svg>
  );
}
