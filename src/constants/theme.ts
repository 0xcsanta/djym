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

/**
 * Deux thèmes sombres au choix (Profil > Thème). Mêmes clés partout : un composant ne connaît
 * que le nom du jeton (theme.primary, theme.surface…), jamais la couleur elle-même.
 */
export const Themes = {
  /** Nuit bleue : fond presque noir, bleu électrique */
  nuit: {
    bg: '#07090D',
    surface: '#10141B',
    surface2: '#1A202A',
    ink: '#EEF2F7',
    ink2: '#8C96A5',
    line: '#1F2631',
    input: '#161B24',
    primary: '#3D7BFF',
    onPrimary: '#FFFFFF',
    accentText: '#7FA8FF',
    ok: '#2EAA6A',
    okText: '#4ADE80',
    danger: '#FF6B78',
    dangerSurface: 'rgba(255, 107, 120, 0.16)',
    warmup: '#F0B400',
    /** fond d'une série validée */
    doneRow: 'rgba(46, 170, 106, 0.16)',
    record: '#FF6B78',
    recordSurface: 'rgba(214, 40, 57, 0.2)',
    /** bandeau du minuteur de repos */
    restBg: '#1A202A',
    restInk: '#EEF2F7',
    /** cartes en verre : fond translucide flouté, liseré clair, bord haut plus lumineux */
    glass: 'rgba(20, 27, 39, 0.58)',
    glassLine: 'rgba(255, 255, 255, 0.07)',
    glassEdge: 'rgba(255, 255, 255, 0.16)',
    /** halo lumineux autour des éléments en couleur d'accent */
    glow: 'rgba(61, 123, 255, 0.55)',
    /** barre d'onglets flottante */
    tabBar: 'rgba(14, 18, 26, 0.72)',
    tabActive: 'rgba(61, 123, 255, 0.2)',
  },
  /** Citron : noir, vert citron (texte noir sur les boutons citron) */
  citron: {
    bg: '#080907',
    surface: '#121410',
    surface2: '#1C1F18',
    ink: '#F2F5EA',
    ink2: '#8E9483',
    line: '#23271C',
    input: '#181B14',
    primary: '#D4FF3A',
    onPrimary: '#0A0B07',
    accentText: '#D4FF3A',
    ok: '#2EAA6A',
    okText: '#4ADE80',
    danger: '#FF6B78',
    dangerSurface: 'rgba(255, 107, 120, 0.16)',
    warmup: '#F0B400',
    doneRow: 'rgba(46, 170, 106, 0.16)',
    record: '#FF6B78',
    recordSurface: 'rgba(214, 40, 57, 0.2)',
    restBg: '#1C1F18',
    restInk: '#F2F5EA',
    glass: 'rgba(24, 28, 20, 0.58)',
    glassLine: 'rgba(255, 255, 255, 0.07)',
    glassEdge: 'rgba(255, 255, 255, 0.16)',
    glow: 'rgba(212, 255, 58, 0.45)',
    tabBar: 'rgba(16, 18, 13, 0.72)',
    tabActive: 'rgba(212, 255, 58, 0.14)',
  },
} as const;

export type ThemeName = keyof typeof Themes;
export const THEME_NAMES = Object.keys(Themes) as ThemeName[];
export type ThemeColor = keyof typeof Themes.nuit;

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
