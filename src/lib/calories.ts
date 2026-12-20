/**
 * Calories dépensées pendant une séance de musculation, estimées avec la méthode des MET
 * (équivalent métabolique) : kcal = MET × poids (kg) × durée (h).
 * MET 5 : musculation d'intensité modérée à soutenue (Compendium of Physical Activities).
 * C'est une estimation : l'écart réel peut dépasser 20 %.
 */
export const STRENGTH_MET = 5;

export function estimateKcal(weightKg: number, minutes: number, met = STRENGTH_MET): number {
  if (weightKg <= 0 || minutes <= 0) return 0;
  return Math.round(met * weightKg * (minutes / 60));
}
