/**
 * Kilos ou livres. Tout est calculé et enregistré en kg ; les livres n'existent qu'à l'écran et au clavier.
 */
import { usePrefs } from '@/lib/prefs';
import { parseNumber } from '@/lib/workout-math';

export type WeightUnit = 'kg' | 'lb';
export const WEIGHT_UNITS: WeightUnit[] = ['kg', 'lb'];

/** une livre en kg */
export const LB = 0.45359237;

/** Unité choisie, hors composant (dans un composant : useWeight). */
export const currentUnit = (): WeightUnit => usePrefs.getState().weightUnit;

/** Poids enregistré -> poids à montrer. 135 lb est gardé en 61,23 kg : au retour, on retombe sur 135 et pas sur 134,99. */
export function toUnit(kg: number, unit: WeightUnit): number {
  if (unit === 'kg') return kg;
  const lb = kg / LB;
  const quarter = Math.round(lb * 4) / 4;
  return Math.abs(lb - quarter) < 0.04 ? quarter : Math.round(lb * 10) / 10;
}

/** Poids dans l'unité choisie -> kg, à la précision de la base. */
export function fromUnit(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : Math.round(value * LB * 100) / 100;
}

/** Texte tapé -> texte en kg. Ce qui n'est pas un nombre reste tel quel, la validation le refusera. */
export function typedToKg(text: string, unit: WeightUnit): string {
  const n = unit === 'kg' ? null : parseNumber(text);
  return n === null ? text : String(fromUnit(n, unit));
}

/** Texte en kg -> texte à montrer dans le champ. */
export function kgToTyped(kg: string, unit: WeightUnit): string {
  const n = unit === 'kg' ? null : parseNumber(kg);
  return n === null ? kg : String(toUnit(n, unit));
}
