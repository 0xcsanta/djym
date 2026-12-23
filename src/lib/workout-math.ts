/** Calculs de séance : mêmes formules que la fonction SQL exercise_history. */
import type { WeightUnit } from '@/lib/units';

/** Lit un nombre saisi au clavier, virgule ou point. Renvoie null si vide ou invalide. */
export function parseNumber(input: string | undefined): number | null {
  if (!input) return null;
  const n = Number(input.replace(',', '.').trim());
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** 1RM estimé (Epley) : charge × (1 + reps / 30), la charge seule pour 1 rep. Null au-delà de 30 reps. */
export function estimated1RM(weightKg: number | null, reps: number | null): number | null {
  if (!weightKg || !reps || reps < 1 || reps > 30) return null;
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

/** Nombre avec la virgule ou le point selon la langue, sans zéros inutiles (87,5 ; 102). */
export function formatNumber(value: number, lang: string, maxDecimals = 2): string {
  return new Intl.NumberFormat(lang, { maximumFractionDigits: maxDecimals }).format(value);
}

/** « 42 min 18 s », ou « 1 h 05 min » au-delà d'une heure. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`;
  return `${m} min ${String(s).padStart(2, '0')} s`;
}

/** Chrono de la séance : « 24:10 », « 1:05:09 ». */
export function formatTimer(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** Compte à rebours « 1:12 ». */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Durée de repos courte : « 45 s », « 2 min », « 1 min 30 ». */
export function formatRest(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m} min ${String(s).padStart(2, '0')}` : `${m} min`;
}

/** Disques du plus lourd au plus léger. Mêmes couleurs dans les deux séries, pas les mêmes poids. */
export const PLATES = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [55, 45, 35, 25, 10, 5, 2.5],
} as const;
export type PlateSize = (typeof PLATES)[WeightUnit][number];

/** Barre olympique : celle qu'on suppose tant qu'une autre n'a pas été choisie. */
export const BAR_WEIGHT: Record<WeightUnit, number> = { kg: 20, lb: 45 };
/** Barres courantes. Les autres se tapent à la main. */
export const BAR_CHOICES: Record<WeightUnit, { weight: number; kind: 'standard' | 'light' | 'short' }[]> = {
  kg: [
    { weight: 20, kind: 'standard' },
    { weight: 15, kind: 'light' },
    { weight: 10, kind: 'short' },
  ],
  lb: [
    { weight: 45, kind: 'standard' },
    { weight: 35, kind: 'light' },
    { weight: 25, kind: 'short' },
  ],
};
export const BAR_MAX: Record<WeightUnit, number> = { kg: 60, lb: 130 };

/** Disques à mettre de chaque côté de la barre, pour une charge totale. `exact` : faux si aucun disque ne tombe juste. */
export function platesPerSide(total: number, unit: WeightUnit, bar: number): { plates: PlateSize[]; exact: boolean } {
  let side = (total - bar) / 2;
  const plates: PlateSize[] = [];
  for (const p of PLATES[unit]) {
    if (p === 55) continue; // rare en salle : on charge avec des 45 lb
    while (side >= p - 1e-9 && plates.length < 12) {
      side -= p;
      plates.push(p);
    }
  }
  return { plates, exact: side < 0.1 };
}

/** Hauteur d'un champ de note : sur le web, il ne s'agrandit pas tout seul avec le texte. */
export function noteHeight(text: string): number {
  const lines = text.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 40)), 0);
  return Math.max(44, lines * 20 + 22);
}
