import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { GymColors as C } from '@/constants/theme';
import type { TechniqueId } from '@/lib/techniques';

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** haltère vu de face, centré en x, y */
const dumbbell = (x: number, y: number, k: number, color: string) => (
  <G transform={`translate(${x} ${y}) scale(${k})`}>
    <Rect x={-20} y={-4} width={40} height={8} rx={3} fill={C.steel} />
    <Rect x={-26} y={-18} width={13} height={36} rx={5} fill={color} />
    <Rect x={13} y={-18} width={13} height={36} rx={5} fill={color} />
  </G>
);

/** Ce qui se passe pendant la série, en un dessin. */
const ART: Record<TechniqueId, ReactNode> = {
  // de plus en plus léger
  drop: (
    <>
      {dumbbell(28, 24, 0.95, C.red)}
      {dumbbell(52, 54, 0.72, C.orange)}
      {dumbbell(72, 78, 0.5, C.yellow)}
      <Path d="M14 58L34 84M34 70V84H20" {...line} stroke={C.steelLight} strokeWidth={6} />
    </>
  ),
  // pause au milieu
  rest_pause: (
    <>
      <Circle cx={50} cy={50} r={42} fill={C.blue} />
      <Path d="M50 8A42 42 0 0 1 92 50H50Z" fill={C.yellow} />
      <Path d="M39 36V64M61 36V64" {...line} stroke={C.paper} strokeWidth={11} />
    </>
  ),
  // le petit, puis le gros
  pre: (
    <>
      {dumbbell(26, 26, 0.62, C.yellow)}
      <Path d="M52 26H72V42M62 34L72 44L82 34" {...line} stroke={C.steelLight} strokeWidth={6} />
      {dumbbell(52, 72, 1.25, C.red)}
    </>
  ),
  // le gros, puis le petit
  post: (
    <>
      {dumbbell(42, 28, 1.25, C.red)}
      <Path d="M26 60V76H42M34 66L44 76L34 86" {...line} stroke={C.steelLight} strokeWidth={6} />
      {dumbbell(72, 76, 0.62, C.yellow)}
    </>
  ),
  // l'un puis l'autre
  antagonist: (
    <>
      <Circle cx={31} cy={50} r={20} fill={C.orange} />
      <Circle cx={69} cy={50} r={20} fill={C.blue} />
      <Path d="M22 22C36 6 64 6 78 20M80 6V21H65M78 78C64 94 36 94 22 80M20 94V79H35" {...line} stroke={C.steelLight} strokeWidth={6} />
    </>
  ),
  // 100 répétitions
  hundred: (
    <>
      <Circle cx={50} cy={50} r={44} fill={C.red} />
      <Circle cx={50} cy={50} r={35} {...line} stroke={C.redDark} strokeWidth={3} />
      <Path d="M24 43L31 37V64" {...line} stroke={C.paper} strokeWidth={7} />
      <Ellipse cx={48} cy={50} rx={8} ry={13} {...line} stroke={C.paper} strokeWidth={7} />
      <Ellipse cx={72} cy={50} rx={8} ry={13} {...line} stroke={C.paper} strokeWidth={7} />
    </>
  ),
  // escargot
  super_slow: (
    <>
      <Path d="M6 82C10 74 18 74 26 74H70C78 74 78 62 78 52C78 42 92 42 92 54C92 74 86 84 72 84H10C6 84 5 83 6 82Z" fill={C.yellow} />
      <Path d="M80 46L76 32M90 47L93 33" {...line} stroke={C.yellow} strokeWidth={4} />
      <Circle cx={76} cy={30} r={4} fill={C.paper} />
      <Circle cx={93} cy={31} r={4} fill={C.paper} />
      <Circle cx={43} cy={48} r={29} fill={C.orange} />
      <Path d="M43 70C28 70 22 58 24 47C26 36 38 30 48 34C58 38 60 50 54 56C48 62 38 58 39 50" {...line} stroke={C.redDark} strokeWidth={5} opacity={0.7} />
    </>
  ),
  // parachute : la charge descend doucement
  negatives: (
    <>
      <Path d="M8 42C10 18 28 6 50 6C72 6 90 18 92 42C84 36 76 36 69 42C63 36 57 36 50 42C43 36 37 36 31 42C24 36 16 36 8 42Z" fill={C.blue} />
      <Path d="M50 6C38 12 32 26 31 42C37 36 43 36 50 42C57 36 63 36 69 42C68 26 62 12 50 6Z" fill={C.paper} />
      <Path d="M10 42L40 72M31 42L46 70M69 42L54 70M90 42L60 72" {...line} stroke={C.steel} strokeWidth={2.5} />
      {dumbbell(50, 80, 0.8, C.red)}
    </>
  ),
  // un seul bras travaille
  unilateral: (
    <>
      <Circle cx={36} cy={20} r={11} fill={C.steelLight} />
      <Path d="M36 42V64M36 66L27 92M36 66L47 92M26 42L16 66" {...line} stroke={C.steel} strokeWidth={11} />
      <Path d="M30 41H48L66 58L74 38" {...line} stroke={C.orange} strokeWidth={12} />
      {dumbbell(74, 26, 0.85, C.lime)}
    </>
  ),
  // flamme sur un ressort tendu
  tension: (
    <>
      <Path d="M52 4C56 20 78 28 78 52C78 68 66 78 50 78C34 78 22 68 22 52C22 40 29 34 33 26C37 31 39 34 41 37C47 28 50 18 52 4Z" fill={C.orange} />
      <Path d="M51 36C54 45 64 50 64 60C64 70 58 75 50 75C42 75 36 70 36 62C36 55 40 52 43 47C45 50 46 52 48 53C50 48 51 43 51 36Z" fill={C.yellow} />
      <Path d="M6 90H20L26 82L36 97L46 82L56 97L66 82L76 97L82 90H94" {...line} stroke={C.steelLight} strokeWidth={5} />
    </>
  ),
  // feu tricolore
  stop_go: (
    <>
      <Rect x={28} y={4} width={44} height={92} rx={16} fill={C.iron} />
      <Circle cx={50} cy={24} r={12} fill={C.red} />
      <Circle cx={50} cy={50} r={12} fill={C.ironDark} />
      <Circle cx={50} cy={76} r={12} fill={C.green} />
    </>
  ),
  // une boucle d'exercices
  circuit: (
    <>
      <Path d="M66 18A36 36 0 0 1 86 52M72 79A36 36 0 0 1 32 81M14 54A36 36 0 0 1 32 19" {...line} stroke={C.steelLight} strokeWidth={6} />
      <Path d="M76 44L86 54L94 42M44 74L31 81L41 92M20 16L33 18L29 31" {...line} stroke={C.steelLight} strokeWidth={6} />
      <Circle cx={50} cy={16} r={13} fill={C.red} />
      <Circle cx={83} cy={71} r={13} fill={C.blue} />
      <Circle cx={17} cy={71} r={13} fill={C.yellow} />
    </>
  ),
};

/** Dessin d'un style de série. Décoratif : son nom est toujours écrit à côté. */
export function StyleArt({ id, size }: { id: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {ART[id as TechniqueId]}
    </Svg>
  );
}
