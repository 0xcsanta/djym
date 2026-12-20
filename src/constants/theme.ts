/**
 * Jetons de design djym.
 * Les couleurs d'accent reprennent les disques de compétition (IWF) : chaque teinte a déjà
 * un sens pour quelqu'un qui soulève. Ne jamais écrire une couleur en dur dans un composant.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Plates = {
  p25: '#D62839', // rouge : records
  p20: '#2459C9', // bleu : action principale
  p15: '#F0B400', // jaune : échauffement
  p10: '#23955B', // vert : série validée, repos
  p5: '#ECECE8', // blanc : petits disques
  steel: '#8C939B', // acier : barre, 2,5 kg et moins
} as const;

export const Colors = {
  light: {
    bg: '#EEF0ED',
    surface: '#FFFFFF',
    surface2: '#E3E6E2',
    ink: '#1A1D21',
    ink2: '#5B6168',
    line: '#D3D7D2',
    input: '#F4F5F3',
    primary: '#2459C9',
    onPrimary: '#FFFFFF',
    accentText: '#2459C9',
    ok: '#23955B',
    okText: '#1C7A4A',
    danger: '#B81F2F',
    dangerSurface: 'rgba(214, 40, 57, 0.12)',
    warmup: '#B38600',
    /** fond d'une série validée */
    doneRow: 'rgba(35, 149, 91, 0.11)',
    record: '#B81F2F',
    recordSurface: 'rgba(214, 40, 57, 0.12)',
    /** bandeau du minuteur de repos */
    restBg: '#1A1D21',
    restInk: '#EEF0ED',
  },
  dark: {
    bg: '#111315',
    surface: '#1A1D20',
    surface2: '#25292D',
    ink: '#ECEEEA',
    ink2: '#9BA2A9',
    line: '#2D3236',
    input: '#24282C',
    primary: '#3B6FE0',
    onPrimary: '#FFFFFF',
    accentText: '#7FA3F0',
    ok: '#2EAA6A',
    okText: '#2EAA6A',
    danger: '#FF6B78',
    dangerSurface: 'rgba(214, 40, 57, 0.2)',
    warmup: '#F0B400',
    doneRow: 'rgba(46, 170, 106, 0.15)',
    record: '#FF6B78',
    recordSurface: 'rgba(214, 40, 57, 0.2)',
    restBg: '#2A2F35',
    restInk: '#ECEEEA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;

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
