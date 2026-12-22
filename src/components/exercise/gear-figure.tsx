import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { Plates } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Dessin d'un matériel : structure en gris, ce qu'on prend en main ou ce qui pèse en couleur. */
export function GearFigure({ gear, size }: { gear: string; size: number }) {
  const { primary, ghost } = useTheme();
  const steel = Plates.steel;
  const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const drawings: Record<string, ReactNode> = {
    barbell: (
      <>
        <Rect x={2} y={47} width={96} height={6} rx={3} fill={steel} />
        <Rect x={13} y={24} width={10} height={52} rx={4} fill={primary} />
        <Rect x={77} y={24} width={10} height={52} rx={4} fill={primary} />
        <Rect x={25} y={33} width={7} height={34} rx={3} fill={ghost} />
        <Rect x={68} y={33} width={7} height={34} rx={3} fill={ghost} />
      </>
    ),
    dumbbell: (
      <G transform="rotate(-35 50 50)">
        <Rect x={30} y={45} width={40} height={10} rx={4} fill={steel} />
        <Rect x={20} y={26} width={14} height={48} rx={5} fill={primary} />
        <Rect x={66} y={26} width={14} height={48} rx={5} fill={primary} />
        <Rect x={9} y={34} width={9} height={32} rx={4} fill={ghost} />
        <Rect x={82} y={34} width={9} height={32} rx={4} fill={ghost} />
      </G>
    ),
    machine: (
      <>
        <Path d="M18 90V12H46V90M8 90H92" {...line} stroke={steel} strokeWidth={5} />
        {[44, 54, 64, 74].map((y, i) => (
          <Rect key={y} x={23} y={y} width={18} height={8} rx={2} fill={i < 2 ? primary : ghost} />
        ))}
        <Path d="M32 14V44" {...line} stroke={steel} strokeWidth={3} />
        <Rect x={58} y={62} width={32} height={9} rx={4} fill={ghost} />
        <Rect x={80} y={28} width={9} height={36} rx={4} fill={ghost} />
        <Path d="M74 71V90" {...line} stroke={steel} strokeWidth={5} />
        <Path d="M46 24H64V42" {...line} stroke={steel} strokeWidth={5} />
        <Path d="M57 45H71" {...line} stroke={primary} strokeWidth={7} />
      </>
    ),
    cable: (
      <>
        <Path d="M22 90V12H62M10 90H40" {...line} stroke={steel} strokeWidth={6} />
        <Circle cx={66} cy={18} r={10} fill={ghost} />
        <Circle cx={66} cy={18} r={3.5} fill={steel} />
        <Path d="M76 19V52" {...line} stroke={steel} strokeWidth={3} />
        <Path d="M76 52L60 74H92Z" {...line} stroke={primary} strokeWidth={6} />
      </>
    ),
    kettlebell: (
      <>
        <Path d="M34 46C22 14 78 14 66 46" {...line} stroke={steel} strokeWidth={10} />
        <Path d="M50 36C70 36 82 50 82 65C82 76 76 84 69 88H31C24 84 18 76 18 65C18 50 30 36 50 36Z" fill={primary} />
        <Circle cx={50} cy={63} r={11} fill={ghost} />
      </>
    ),
    bodyweight: (
      <>
        <Path d="M8 12H92" {...line} stroke={steel} strokeWidth={6} />
        <Circle cx={50} cy={28} r={8} fill={primary} />
        <Path d="M26 14L34 40L50 44L66 40L74 14M50 44V64M50 64L43 78L48 92M50 64L57 78L52 92" {...line} stroke={primary} strokeWidth={8} />
      </>
    ),
    band: (
      <>
        <Path d="M28 24C6 44 10 86 36 80C56 75 48 48 68 40C80 36 88 46 82 58" {...line} stroke={primary} strokeWidth={9} />
        <Path d="M20 14L36 32" {...line} stroke={steel} strokeWidth={11} />
        <Path d="M72 58L92 66" {...line} stroke={steel} strokeWidth={11} />
      </>
    ),
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {drawings[gear] ?? [26, 50, 74].map((x) => <Circle key={x} cx={x} cy={50} r={7} fill={primary} />)}
    </Svg>
  );
}
