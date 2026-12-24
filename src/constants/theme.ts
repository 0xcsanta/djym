/**
 * Jetons de design djym.
 * Les couleurs d'accent reprennent les disques de compétition (IWF) : chaque teinte a déjà
 * un sens pour quelqu'un qui soulève. Ne jamais écrire une couleur en dur dans un composant.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Plates = {
  p25: '#D62839', // rouge : records
  p20: '#2459C9', // bleu
  p15: '#F0B400', // jaune : échauffement
  p10: '#23955B', // vert : série validée, repos
  p5: '#ECECE8', // blanc : petits disques
  steel: '#8C939B', // acier : barre, 2,5 kg et moins
} as const;

/** Thème sombre : noir et jaune citron. Un composant ne connaît que le nom du jeton (theme.primary, theme.surface…). */
export const Colors = {
  bg: '#080907',
  surface: '#121410',
  surface2: '#1C1F18',
  ink: '#F2F5EA',
  ink2: '#8E9483',
  line: '#23271C',
  input: '#181B14',
  /** boutons et ronds jaunes, toujours avec onPrimary dessus */
  primary: '#D4FF3A',
  /** données dessinées : muscles, barres, courbes, régularité */
  accent: '#D4FF3A',
  /** avancement et choix en cours : barres de progression, contour de ce qui est sélectionné */
  active: '#D4FF3A',
  /** texte noir sur les boutons jaunes */
  onPrimary: '#0A0B07',
  accentText: '#D4FF3A',
  ok: '#2EAA6A',
  okText: '#4ADE80',
  danger: '#FF6B78',
  dangerSurface: 'rgba(255, 107, 120, 0.16)',
  warmup: '#F0B400',
  /** fond d'une série validée */
  doneRow: 'rgba(46, 170, 106, 0.16)',
  record: '#4ADE80',
  recordSurface: 'rgba(214, 40, 57, 0.2)',
  /** bandeau du minuteur de repos */
  restBg: '#1C1F18',
  restInk: '#F2F5EA',
  /** fond discret en couleur d'accent */
  accentSoft: 'rgba(212, 255, 58, 0.12)',
  /** disques pas encore chargés, silhouettes : présent mais éteint */
  ghost: '#3F4634',
  /** barres d'un graphique, sauf celle qu'on regarde */
  bar: '#33392A',
} as const;

export type ThemeColor = keyof typeof Colors;
export type Palette = Record<ThemeColor, string>;

/**
 * Thème clair : blanc, gris neutres, boutons du même jaune. Le jaune ne se voit pas sur le blanc sans fond noir :
 * les données passent en rouge (comme le mannequin et les disques), les choix et les liens en noir.
 */
export const LightColors: Palette = {
  bg: '#FFFFFF',
  surface: '#F5F5F3',
  surface2: '#EAEAE6',
  ink: '#12140E',
  ink2: '#62635E',
  line: '#E4E4E0',
  input: '#F2F2EF',
  primary: '#D4FF3A',
  accent: '#F0433F',
  active: '#12140E',
  onPrimary: '#0A0B07',
  accentText: '#12140E',
  ok: '#3DBD7A',
  okText: '#14783F',
  danger: '#C4213A',
  dangerSurface: 'rgba(196, 33, 58, 0.1)',
  warmup: '#9A5B00',
  doneRow: 'rgba(46, 170, 106, 0.14)',
  record: '#14783F',
  recordSurface: 'rgba(214, 40, 57, 0.12)',
  restBg: '#EAEAE6',
  restInk: '#12140E',
  accentSoft: 'rgba(212, 255, 58, 0.38)',
  ghost: '#CBCBC5',
  bar: '#D3D3CE',
};

/** Aliments dessinés de l'onglet Nutrition. */
export const FoodColors = {
  bread: '#F6D9A2',
  crust: '#C98540',
  white: '#F4F1E8',
  yolk: '#FFC02E',
  coffee: '#5B3A25',
  leaf: '#7CC95A',
  leafDark: '#3F9A4B',
  tomato: '#F0533F',
  carrot: '#FF8A3D',
  salmon: '#FF8570',
  salmonLight: '#FFC1B0',
  plate: '#CBD3C4',
  bowl: '#4C86C6',
  bowlRim: '#6FA5DE',
  steel: '#8C939B',
} as const;

/** Protéines, glucides, lipides : une couleur chacun, partout. */
export const MacroColors = { protein: '#FF8A3D', carbs: '#3DC8FF', fat: '#C77DFF' } as const;

/** Objets dessinés des onglets Séances et Progrès (matériel, chrono, trophée…). */
export const GymColors = {
  iron: '#5B625A',
  ironDark: '#3A4038',
  steel: '#AEB6BD',
  steelLight: '#DDE2E6',
  paper: '#F4F1E8',
  ink: '#2B3029',
  red: '#F0433F',
  redDark: '#B9262B',
  blue: '#3E7BE0',
  blueDark: '#2A57A8',
  yellow: '#FFC02E',
  orange: '#FF8A3D',
  green: '#3FB36B',
  lime: '#D4FF3A',
  skin: '#D9DAD6',
  heat: '#FF203A',
} as const;

/** Familles de police chargées dans src/app/_layout.tsx (fichiers dans assets/fonts). */
export const Fonts = {
  regular: 'Archivo-Regular',
  medium: 'Archivo-Medium',
  semibold: 'Archivo-SemiBold',
  bold: 'Archivo-Bold',
  /** Archivo élargi : chiffres, titres d'écran */
  displayBold: 'ArchivoExpanded-Bold',
  display: 'ArchivoExpanded-ExtraBold',
} as const;

export const FontFiles = {
  [Fonts.regular]: require('@/assets/fonts/Archivo-Regular.ttf'),
  [Fonts.medium]: require('@/assets/fonts/Archivo-Medium.ttf'),
  [Fonts.semibold]: require('@/assets/fonts/Archivo-SemiBold.ttf'),
  [Fonts.bold]: require('@/assets/fonts/Archivo-Bold.ttf'),
  [Fonts.displayBold]: require('@/assets/fonts/ArchivoExpanded-Bold.ttf'),
  [Fonts.display]: require('@/assets/fonts/ArchivoExpanded-ExtraBold.ttf'),
};

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 9,
  md: 12,
  lg: 18,
  pill: 999,
} as const;

/** Hauteur minimale d'une zone tactile (44 pt iOS, 48 dp Android). */
export const TouchTarget = Platform.select({ android: 48, default: 44 });

export const MaxContentWidth = 560;

/** Marge à gauche et à droite de toutes les pages. */
export const PagePadding = 18;
