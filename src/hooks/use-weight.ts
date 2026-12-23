import { useTranslation } from 'react-i18next';

import { usePrefs } from '@/lib/prefs';
import { lengthUnit, toLength, toUnit } from '@/lib/units';
import { formatNumber } from '@/lib/workout-math';

/** Écrit les poids (toujours donnés en kg) et les longueurs (en cm) dans l'unité choisie. */
export function useWeight() {
  const lang = useTranslation().i18n.language;
  const unit = usePrefs((s) => s.weightUnit);
  /** « 82,5 » */
  const number = (kg: number, decimals = 2) => formatNumber(toUnit(kg, unit), lang, decimals);
  /** « 82,5 kg », « 180 lb » */
  const text = (kg: number, decimals = 2) => `${number(kg, decimals)} ${unit}`;
  /** total soulevé, sans décimale */
  const total = (kg: number) => text(kg, 0);
  /** grand total, raccourci : « 12,4 t », « 124k lb » */
  const short = (kg: number) => {
    if (unit === 'kg') return kg >= 10000 ? `${formatNumber(kg / 1000, lang, 1)} t` : total(kg);
    const lb = toUnit(kg, unit);
    return lb >= 100000 ? `${formatNumber(lb / 1000, lang, 0)}k lb` : total(kg);
  };
  /** « 82,5 cm », « 32.5 in » */
  const length = (cm: number) => `${formatNumber(toLength(cm, unit), lang, 2)} ${lengthUnit(unit)}`;
  return { unit, number, text, total, short, length };
}
