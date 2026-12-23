import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { GymColors as C } from '@/constants/theme';

export type GymArtName =
  | 'programs' | 'exercises' | 'warmup' | 'stretch' | 'techniques' | 'custom' | 'cycle' | 'target' | 'empty' | 'routine'
  | 'report' | 'recovery' | 'scale' | 'history' | 'streak' | 'time' | 'volume' | 'trophy' | 'sets';

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ART: Record<GymArtName, ReactNode> = {
  // carnet d'entraînement, avec sa barre
  programs: (
    <>
      <Rect x={18} y={8} width={64} height={84} rx={9} fill={C.blue} />
      <Rect x={18} y={8} width={13} height={84} rx={6} fill={C.blueDark} />
      <Rect x={39} y={22} width={34} height={24} rx={4} fill={C.paper} />
      <Path d="M43 34H69" {...line} stroke={C.steel} strokeWidth={4} />
      <Rect x={46} y={27} width={5} height={14} rx={2} fill={C.red} />
      <Rect x={61} y={27} width={5} height={14} rx={2} fill={C.red} />
      <Path d="M41 60H70M41 71H60" {...line} stroke={C.paper} strokeWidth={5} opacity={0.75} />
      <Path d="M66 84V96L71 92L76 96V84Z" fill={C.yellow} />
    </>
  ),
  // haltère posé
  exercises: (
    <G transform="rotate(-24 50 50)">
      <Rect x={24} y={44} width={52} height={12} rx={4} fill={C.steel} />
      <Path d="M36 46V54M43 46V54M50 46V54M57 46V54M64 46V54" {...line} stroke={C.iron} strokeWidth={2.5} />
      <Rect x={14} y={24} width={16} height={52} rx={6} fill={C.red} />
      <Rect x={5} y={32} width={11} height={36} rx={5} fill={C.redDark} />
      <Rect x={70} y={24} width={16} height={52} rx={6} fill={C.red} />
      <Rect x={84} y={32} width={11} height={36} rx={5} fill={C.redDark} />
      <Path d="M19 31V69M75 31V69" {...line} stroke={C.paper} strokeWidth={3} opacity={0.35} />
    </G>
  ),
  // corde à sauter
  warmup: (
    <>
      <Path d="M27 42C2 74 24 94 50 92C76 94 98 74 73 42" {...line} stroke={C.yellow} strokeWidth={6} />
      <G transform="rotate(-24 29 28)">
        <Rect x={22} y={8} width={15} height={38} rx={7} fill={C.red} />
        <Path d="M24 18H35M24 26H35" {...line} stroke={C.redDark} strokeWidth={3} />
      </G>
      <G transform="rotate(24 71 28)">
        <Rect x={63} y={8} width={15} height={38} rx={7} fill={C.red} />
        <Path d="M65 18H76M65 26H76" {...line} stroke={C.redDark} strokeWidth={3} />
      </G>
    </>
  ),
  // tapis roulé et élastique
  stretch: (
    <>
      <Path d="M30 40H82C90 40 95 46 95 56C95 66 90 72 82 72H30Z" fill={C.green} />
      <Path d="M44 40V72M58 40V72M72 40V72" {...line} stroke={C.ink} strokeWidth={2} opacity={0.18} />
      <Circle cx={30} cy={56} r={24} fill={C.green} />
      <Path d="M30 40A16 16 0 1 0 46 56A11 11 0 1 0 30 67A5 5 0 1 0 30 57" {...line} stroke={C.ink} strokeWidth={4} opacity={0.42} />
      <Rect x={6} y={78} width={88} height={7} rx={3.5} fill={C.iron} />
    </>
  ),
  // éclair sur un disque
  techniques: (
    <>
      <Circle cx={50} cy={50} r={42} fill={C.iron} />
      <Circle cx={50} cy={50} r={33} fill={C.ironDark} />
      <Path d="M57 8L24 55H45L39 92L76 42H54Z" fill={C.yellow} stroke={C.ironDark} strokeWidth={4} strokeLinejoin="round" />
    </>
  ),
  // réglages d'une séance à la carte
  custom: (
    <>
      <Rect x={12} y={12} width={76} height={76} rx={16} fill={C.iron} />
      <Path d="M28 26V74M50 26V74M72 26V74" {...line} stroke={C.ironDark} strokeWidth={7} />
      <Rect x={19} y={50} width={18} height={12} rx={5} fill={C.lime} />
      <Rect x={41} y={30} width={18} height={12} rx={5} fill={C.orange} />
      <Rect x={63} y={58} width={18} height={12} rx={5} fill={C.blue} />
    </>
  ),
  // semaines qui montent, puis une plus légère
  cycle: (
    <>
      <Rect x={8} y={58} width={17} height={30} rx={5} fill={C.blue} />
      <Rect x={30} y={42} width={17} height={46} rx={5} fill={C.green} />
      <Rect x={52} y={22} width={17} height={66} rx={5} fill={C.yellow} />
      <Rect x={74} y={64} width={17} height={24} rx={5} fill={C.iron} />
      <Path d="M12 42L34 26L56 8" {...line} stroke={C.paper} strokeWidth={5} />
      <Path d="M46 7H58V19" {...line} stroke={C.paper} strokeWidth={5} />
    </>
  ),
  // cible
  target: (
    <>
      <Circle cx={46} cy={54} r={38} fill={C.red} />
      <Circle cx={46} cy={54} r={28} fill={C.paper} />
      <Circle cx={46} cy={54} r={18} fill={C.red} />
      <Circle cx={46} cy={54} r={7} fill={C.paper} />
      <Path d="M46 54L80 20" {...line} stroke={C.ink} strokeWidth={5} />
      <Path d="M74 26V12L86 4V14H96L88 26Z" fill={C.yellow} />
    </>
  ),
  // kettlebell
  empty: (
    <>
      <Path d="M34 46C22 10 78 10 66 46" {...line} stroke={C.steel} strokeWidth={11} />
      <Path d="M50 32C74 32 86 48 86 65C86 77 80 86 72 90H28C20 86 14 77 14 65C14 48 26 32 50 32Z" fill={C.blue} />
      <Circle cx={50} cy={64} r={15} fill={C.paper} />
      <Path d="M50 57V71M43 64H57" {...line} stroke={C.blueDark} strokeWidth={5} />
    </>
  ),
  // fiche avec une étoile
  routine: (
    <>
      <Rect x={18} y={14} width={64} height={78} rx={9} fill={C.paper} />
      <Rect x={36} y={6} width={28} height={16} rx={6} fill={C.steel} />
      <Path d="M29 42L34 47L43 36M29 62L34 67L43 56" {...line} stroke={C.green} strokeWidth={5} />
      <Path d="M52 42H71M52 62H71M30 80H60" {...line} stroke={C.steel} strokeWidth={5} />
    </>
  ),
  // fiche avec un graphique
  report: (
    <>
      <Rect x={16} y={12} width={68} height={80} rx={9} fill={C.paper} />
      <Rect x={35} y={5} width={30} height={15} rx={6} fill={C.steel} />
      <Rect x={27} y={58} width={10} height={22} rx={3} fill={C.blue} />
      <Rect x={41} y={48} width={10} height={32} rx={3} fill={C.green} />
      <Rect x={55} y={54} width={10} height={26} rx={3} fill={C.yellow} />
      <Rect x={69} y={38} width={8} height={42} rx={3} fill={C.red} />
      <Path d="M28 42L43 32L57 38L72 25" {...line} stroke={C.ink} strokeWidth={4} />
    </>
  ),
  // pile qui se recharge
  recovery: (
    <>
      <Rect x={38} y={5} width={24} height={12} rx={4} fill={C.steel} />
      <Rect x={22} y={13} width={56} height={80} rx={12} fill={C.steelLight} />
      <Rect x={29} y={20} width={42} height={66} rx={7} fill={C.ironDark} />
      <Rect x={29} y={42} width={42} height={44} rx={7} fill={C.green} />
      <Path d="M54 30L37 57H48L45 77L63 49H52Z" fill={C.paper} />
    </>
  ),
  // balance
  scale: (
    <>
      <Rect x={9} y={12} width={82} height={78} rx={17} fill={C.steelLight} />
      <Path d="M26 47C26 29 37 22 50 22C63 22 74 29 74 47Z" fill={C.ink} />
      <Path d="M35 40L38 35M50 33V28M65 40L62 35" {...line} stroke={C.paper} strokeWidth={3} />
      <Path d="M50 46L59 32" {...line} stroke={C.red} strokeWidth={4.5} />
      <Path d="M28 60V78M38 60V78M62 60V78M72 60V78" {...line} stroke={C.steel} strokeWidth={5} />
    </>
  ),
  // calendrier coché
  history: (
    <>
      <Rect x={10} y={16} width={80} height={74} rx={11} fill={C.paper} />
      <Path d="M10 38V27C10 21 15 16 21 16H79C85 16 90 21 90 27V38Z" fill={C.blue} />
      <Path d="M31 8V24M69 8V24" {...line} stroke={C.steel} strokeWidth={6} />
      {[27, 50, 73].map((x) => (
        <Rect key={x} x={x - 7} y={47} width={14} height={13} rx={4} fill={x === 50 ? C.steelLight : C.green} />
      ))}
      <Rect x={20} y={67} width={14} height={13} rx={4} fill={C.steelLight} />
      <Path d="M44 73L51 80L66 66" {...line} stroke={C.green} strokeWidth={6} />
    </>
  ),
  // flamme
  streak: (
    <>
      <Path d="M52 4C56 22 82 32 82 60C82 80 68 94 50 94C32 94 18 80 18 62C18 48 26 40 31 30C35 36 37 40 40 43C46 32 50 20 52 4Z" fill={C.orange} />
      <Path d="M51 42C54 52 67 57 67 72C67 84 60 91 50 91C40 91 33 84 33 74C33 65 38 61 41 55C43 59 45 61 47 62C50 57 51 50 51 42Z" fill={C.yellow} />
      <Path d="M50 66C52 72 58 74 58 81C58 87 55 91 50 91C45 91 42 87 42 82C42 76 48 73 50 66Z" fill={C.paper} />
    </>
  ),
  // chronomètre
  time: (
    <>
      <Rect x={41} y={3} width={18} height={11} rx={4} fill={C.steel} />
      <Path d="M77 24L84 17" {...line} stroke={C.steel} strokeWidth={8} />
      <Circle cx={50} cy={55} r={39} fill={C.red} />
      <Circle cx={50} cy={55} r={30} fill={C.paper} />
      <Path d="M50 55V25A30 30 0 0 1 78 66Z" fill={C.yellow} />
      <Path d="M50 55V34M50 55L64 62" {...line} stroke={C.ink} strokeWidth={5} />
      <Circle cx={50} cy={55} r={4.5} fill={C.ink} />
    </>
  ),
  // disque de fonte
  volume: (
    <>
      <Ellipse cx={58} cy={52} rx={34} ry={42} fill={C.redDark} />
      <Ellipse cx={46} cy={50} rx={36} ry={43} fill={C.red} />
      <Ellipse cx={46} cy={50} rx={27} ry={33} {...line} stroke={C.redDark} strokeWidth={3} />
      <Ellipse cx={46} cy={50} rx={13} ry={16} fill={C.steelLight} />
      <Ellipse cx={46} cy={50} rx={5.5} ry={7} fill={C.ink} />
      <Path d="M22 30C25 25 29 22 33 20" {...line} stroke={C.paper} strokeWidth={4} opacity={0.6} />
    </>
  ),
  trophy: (
    <>
      <Path d="M26 20H12C10 38 18 48 32 50M74 20H88C90 38 82 48 68 50" {...line} stroke={C.orange} strokeWidth={7} />
      <Path d="M24 10H76C77 40 68 60 50 60C32 60 23 40 24 10Z" fill={C.yellow} />
      <Path d="M34 18C34 32 37 42 42 48" {...line} stroke={C.paper} strokeWidth={5} opacity={0.7} />
      <Path d="M44 58H56L59 76H41Z" fill={C.orange} />
      <Rect x={28} y={75} width={44} height={16} rx={5} fill={C.iron} />
    </>
  ),
  // séries cochées
  sets: (
    <>
      {[14, 41, 68].map((y, i) => (
        <G key={y}>
          <Rect x={8} y={y} width={84} height={20} rx={8} fill={i === 2 ? C.iron : C.steelLight} />
          <Circle cx={21} cy={y + 10} r={5} fill={i === 2 ? C.ironDark : C.iron} />
          <Path d={`M34 ${y + 10}H56`} {...line} stroke={i === 2 ? C.ironDark : C.steel} strokeWidth={5} />
          {i === 2 ? null : <Path d={`M69 ${y + 10}L75 ${y + 15}L84 ${y + 5}`} {...line} stroke={C.green} strokeWidth={5} />}
        </G>
      ))}
    </>
  ),
};

/** Dessin d'un outil ou d'un chiffre de l'app. Décoratif : son nom est toujours écrit à côté. */
export function GymArt({ name, size }: { name: GymArtName; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {ART[name]}
    </Svg>
  );
}
