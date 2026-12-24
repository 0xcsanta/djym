import type { ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { Fonts, GymColors as C } from '@/constants/theme';

export type SettingsArtName = 'auto' | 'light' | 'dark' | 'fr' | 'en' | 'kg' | 'lb' | 'bell' | 'restore';

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const RAYS = 'M50 6V17M50 83V94M6 50H17M83 50H94M19 19L27 27M73 73L81 81M81 19L73 27M27 73L19 81';

/** poids de balance, avec son unité */
const weight = (unit: string, color: string, dark: string) => (
  <>
    <Circle cx={50} cy={21} r={12} {...line} stroke={C.iron} strokeWidth={8} />
    <Path d="M28 34H72C77 34 80 36 81 41L91 82C93 89 89 93 83 93H17C11 93 7 89 9 82L19 41C20 36 23 34 28 34Z" fill={color} />
    <Path d="M9 82L10 78H90L91 82C93 89 89 93 83 93H17C11 93 7 89 9 82Z" fill={dark} />
    <SvgText x={50} y={71} fontSize={31} fontFamily={Fonts.bold} textAnchor="middle" fill={C.paper}>
      {unit}
    </SvgText>
  </>
);

const flag = (id: string, stripes: ReactNode) => (
  <>
    <Defs>
      <ClipPath id={id}>
        <Rect x={5} y={18} width={90} height={64} rx={12} />
      </ClipPath>
    </Defs>
    <G clipPath={`url(#${id})`}>{stripes}</G>
  </>
);

const ART: Record<SettingsArtName, ReactNode> = {
  light: (
    <>
      <Path d={RAYS} {...line} stroke={C.orange} strokeWidth={8} />
      <Circle cx={50} cy={50} r={24} fill={C.yellow} />
    </>
  ),
  dark: (
    <>
      <Path d="M62 10C40 12 23 29 23 52C23 75 41 92 63 92C74 92 84 87 90 79C62 80 46 63 46 43C46 29 52 17 62 10Z" fill={C.blue} />
      <Path d="M76 20L79 29L88 32L79 35L76 44L73 35L64 32L73 29Z" fill={C.yellow} />
    </>
  ),
  // téléphone, moitié jour, moitié nuit
  auto: (
    <>
      <Rect x={23} y={4} width={54} height={92} rx={13} fill={C.ironDark} />
      <Path d="M50 11H64C68 11 70 13 70 17V83C70 87 68 89 64 89H50Z" fill={C.blueDark} />
      <Path d="M50 11H36C32 11 30 13 30 17V83C30 87 32 89 36 89H50Z" fill={C.paper} />
      <Path d="M50 35A15 15 0 0 0 50 65Z" fill={C.yellow} />
      <Path d="M50 35A15 15 0 0 1 50 65Z" fill={C.steelLight} />
    </>
  ),
  fr: flag(
    'flag-fr',
    <>
      <Rect x={5} y={18} width={30} height={64} fill={C.blueDark} />
      <Rect x={35} y={18} width={30} height={64} fill={C.paper} />
      <Rect x={65} y={18} width={30} height={64} fill={C.red} />
    </>,
  ),
  en: flag(
    'flag-en',
    <>
      <Rect x={5} y={18} width={90} height={64} fill={C.blueDark} />
      <Path d="M5 18L95 82M95 18L5 82" stroke={C.paper} strokeWidth={13} />
      <Path d="M5 18L95 82M95 18L5 82" stroke={C.red} strokeWidth={5} />
      <Path d="M50 18V82M5 50H95" stroke={C.paper} strokeWidth={22} />
      <Path d="M50 18V82M5 50H95" stroke={C.red} strokeWidth={12} />
    </>,
  ),
  kg: weight('kg', C.red, C.redDark),
  lb: weight('lb', C.blue, C.blueDark),
  bell: (
    <>
      <Path d="M50 6V16" {...line} stroke={C.orange} strokeWidth={9} />
      <Path d="M40 80H60C60 88 56 93 50 93C44 93 40 88 40 80Z" fill={C.orange} />
      <Path d="M50 12C69 12 77 26 77 43C77 60 81 66 88 72C90 75 89 80 84 80H16C11 80 10 75 12 72C19 66 23 60 23 43C23 26 31 12 50 12Z" fill={C.yellow} />
      <Path d="M36 40C36 31 40 26 46 24" {...line} stroke={C.paper} strokeWidth={5} opacity={0.7} />
    </>
  ),
  restore: (
    <>
      <Path d="M8 22H92V66C92 72 88 76 82 76H50L30 93V76H18C12 76 8 72 8 66Z" fill={C.blue} />
      <Path d="M50 34V51M50 63V64" {...line} stroke={C.paper} strokeWidth={9} />
    </>
  ),
};

/** Dessins des réglages : soleil, lune, drapeaux, unités… */
export function SettingsArt({ name, size = 46 }: { name: SettingsArtName; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {ART[name]}
    </Svg>
  );
}
