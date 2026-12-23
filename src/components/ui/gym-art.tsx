import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { GymColors as C } from '@/constants/theme';
import type { TrainingGoal } from '@/lib/progression';
import type { SetType } from '@/lib/workout-store';

export type GymArtName =
  | 'programs' | 'exercises' | 'warmup' | 'stretch' | 'techniques' | 'custom' | 'cycle' | 'target' | 'empty' | 'routine'
  | 'report' | 'recovery' | 'scale' | 'history' | 'streak' | 'time' | 'volume' | 'trophy' | 'sets'
  | 'lose' | 'maintain' | 'gain' | 'strength' | 'endurance' | 'gym' | 'home' | 'bodyweight' | 'folder' | 'dropSet' | 'failure';

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** pèse-personne, avec ce que doit faire l'aiguille */
const bathroomScale = (needle: string, mark: ReactNode) => (
  <>
    <Rect x={6} y={26} width={64} height={64} rx={14} fill={C.steelLight} />
    <Path d="M18 54C18 39 27 34 38 34C49 34 58 39 58 54Z" fill={C.ink} />
    <Path d={needle} {...line} stroke={C.red} strokeWidth={4.5} />
    <Path d="M20 65V80M29 65V80M47 65V80M56 65V80" {...line} stroke={C.steel} strokeWidth={4.5} />
    {mark}
  </>
);

const ART: Record<GymArtName, ReactNode> = {
  lose: bathroomScale('M38 53L29 42', <Path d="M83 24V66M69 53L83 68L97 53" {...line} stroke={C.green} strokeWidth={9} />),
  maintain: bathroomScale('M38 53V39', <Path d="M72 40H96M72 56H96" {...line} stroke={C.yellow} strokeWidth={9} />),
  // bras fléchi
  gain: (
    <>
      <Path d="M8 90V66C14 52 26 46 38 50C46 38 62 36 72 46C74 40 74 34 71 28L60 27C52 26 51 18 56 14C62 8 74 6 84 10C92 14 95 24 95 38C95 62 82 80 60 84C44 87 28 86 8 90Z" fill={C.orange} />
      <Path d="M38 50C46 38 62 36 72 46C74 52 72 58 67 62" {...line} stroke={C.redDark} strokeWidth={4} opacity={0.55} />
      <Path d="M60 27L71 28C76 26 78 23 78 19M66 14V20" {...line} stroke={C.redDark} strokeWidth={3.5} opacity={0.55} />
      <Path d="M20 10V32M9 21L20 9L31 21" {...line} stroke={C.green} strokeWidth={8} />
    </>
  ),
  // barre très chargée
  strength: (
    <>
      <Rect x={2} y={46} width={96} height={8} rx={4} fill={C.steel} />
      <Rect x={24} y={12} width={12} height={76} rx={5} fill={C.red} />
      <Rect x={64} y={12} width={12} height={76} rx={5} fill={C.red} />
      <Rect x={13} y={18} width={10} height={64} rx={4} fill={C.blue} />
      <Rect x={77} y={18} width={10} height={64} rx={4} fill={C.blue} />
      <Rect x={5} y={30} width={7} height={40} rx={3} fill={C.yellow} />
      <Rect x={88} y={30} width={7} height={40} rx={3} fill={C.yellow} />
    </>
  ),
  // cœur qui bat
  endurance: (
    <>
      <Path d="M50 90C20 68 8 54 8 34C8 20 18 10 31 10C40 10 46 15 50 22C54 15 60 10 69 10C82 10 92 20 92 34C92 54 80 68 50 90Z" fill={C.red} />
      <Path d="M8 50H30L39 32L53 66L62 50H92" {...line} stroke={C.paper} strokeWidth={6} />
    </>
  ),
  // cage à squat avec sa barre
  gym: (
    <>
      <Path d="M24 92V8H76V92" {...line} stroke={C.steel} strokeWidth={8} />
      <Path d="M12 92H36M64 92H88" {...line} stroke={C.iron} strokeWidth={8} />
      <Rect x={2} y={39} width={96} height={6} rx={3} fill={C.steelLight} />
      <Rect x={8} y={20} width={9} height={44} rx={4} fill={C.red} />
      <Rect x={83} y={20} width={9} height={44} rx={4} fill={C.red} />
      <Path d="M36 78H64M42 78V92M58 78V92" {...line} stroke={C.blue} strokeWidth={8} />
    </>
  ),
  // maison, haltère devant
  home: (
    <>
      <Path d="M18 46V84C18 87 20 89 23 89H77C80 89 82 87 82 84V46L50 18Z" fill={C.paper} />
      <Path d="M8 50L50 13L92 50" {...line} stroke={C.red} strokeWidth={10} />
      <Rect x={34} y={64} width={32} height={6} rx={3} fill={C.steel} />
      <Rect x={27} y={52} width={11} height={30} rx={4} fill={C.blue} />
      <Rect x={62} y={52} width={11} height={30} rx={4} fill={C.blue} />
    </>
  ),
  // pompe sur un tapis
  bodyweight: (
    <>
      <Rect x={4} y={82} width={92} height={8} rx={4} fill={C.green} />
      <Circle cx={83} cy={35} r={9} fill={C.orange} />
      <Path d="M70 46L42 60L10 75" {...line} stroke={C.orange} strokeWidth={13} />
      <Path d="M69 47L73 77" {...line} stroke={C.orange} strokeWidth={8} />
    </>
  ),
  // dossier suspendu
  folder: (
    <>
      <Path d="M8 26C8 20 12 16 18 16H38L47 26H82C88 26 92 30 92 36V40H8Z" fill={C.blueDark} />
      <Rect x={18} y={26} width={62} height={34} rx={4} fill={C.paper} />
      <Path d="M8 40H92V76C92 82 88 86 82 86H18C12 86 8 82 8 76Z" fill={C.blue} />
      <Path d="M34 63H66" {...line} stroke={C.steelLight} strokeWidth={4} />
      <Path d="M36 55V71M64 55V71" {...line} stroke={C.yellow} strokeWidth={8} />
    </>
  ),
  // trois disques de plus en plus légers
  dropSet: (
    <>
      <Rect x={2} y={62} width={96} height={7} rx={3.5} fill={C.steel} />
      <Rect x={9} y={37} width={20} height={57} rx={7} fill={C.red} />
      <Rect x={40} y={46} width={18} height={39} rx={6} fill={C.blue} />
      <Rect x={69} y={54} width={15} height={23} rx={5} fill={C.yellow} />
      <Path d="M34 10L80 34" {...line} stroke={C.green} strokeWidth={8} />
      <Path d="M81 15V35L61 38" {...line} stroke={C.green} strokeWidth={8} />
    </>
  ),
  // pile à plat
  failure: (
    <>
      <Rect x={38} y={5} width={24} height={12} rx={4} fill={C.steel} />
      <Rect x={22} y={13} width={56} height={80} rx={12} fill={C.steelLight} />
      <Rect x={29} y={20} width={42} height={66} rx={7} fill={C.ironDark} />
      <Rect x={33} y={71} width={34} height={11} rx={4} fill={C.red} />
      <Path d="M50 32V49" {...line} stroke={C.red} strokeWidth={8} />
      <Circle cx={50} cy={61} r={4.5} fill={C.red} />
    </>
  ),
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

/** Dessin de chaque type de série. */
export const SET_ART: Record<SetType, GymArtName> = { normal: 'exercises', warmup: 'warmup', drop: 'dropSet', failure: 'failure' };

/** Dessin de chaque objectif d'entraînement. */
export const GOAL_ART: Record<TrainingGoal, GymArtName> = { strength: 'strength', hypertrophy: 'gain', endurance: 'endurance' };

/** Dessin d'un outil ou d'un chiffre de l'app. Décoratif : son nom est toujours écrit à côté. */
export function GymArt({ name, size }: { name: GymArtName; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {ART[name]}
    </Svg>
  );
}
