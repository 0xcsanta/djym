/**
 * Mes shakers : ce qu'on met dedans, en grammes, enregistré une fois. Chaque shaker bu ajoute une ligne au journal.
 * Rangés avec les recettes (même table, rien à peser après mélange : le poids est la somme des ingrédients).
 */
import { useMemo } from 'react';

import { INGREDIENTS } from '@/constants/meal-ingredients';
import { portion, sum, type MealEntry, type NewEntry, type Totals } from '@/lib/nutrition';
import { rawGrams, useUserRecipes, type Ingredient, type Recipe } from '@/lib/recipes';

/** Un shaker n'est pas un plat : au-delà, c'est sûrement une erreur de doigt. */
export const MAX_PER_DAY = 10;

export function useShakes(userId: string | undefined): Recipe[] {
  const recipes = useUserRecipes(userId);
  return useMemo(() => recipes.filter((r) => r.shake), [recipes]);
}

export const shakeTotals = (items: Ingredient[]): Totals => sum(items.map((it) => portion(it, it.grams)));

/** La ligne du journal : rangée dans les collations, l'écran Nutrition la montre dans la carte Shakers. */
export function shakeEntry(shake: Pick<Recipe, 'name' | 'items'>, day: string): NewEntry {
  return {
    eatenOn: day,
    meal: 'snack',
    name: shake.name,
    grams: rawGrams(shake.items),
    ...shakeTotals(shake.items),
    source: 'manual',
    foodCode: null,
    barcode: null,
  };
}

/** Range les lignes du jour : celles de chaque shaker (par nom), et le reste pour les repas. */
export function splitShakes(entries: MealEntry[], shakes: Recipe[]): { drunk: Map<string, MealEntry[]>; rest: MealEntry[] } {
  const byName = new Map(shakes.map((s) => [s.name, s.id]));
  const drunk = new Map<string, MealEntry[]>();
  const rest: MealEntry[] = [];
  for (const e of entries) {
    // une ligne sans grammes vient d'un complément coché, pas d'un shaker
    const id = e.meal === 'snack' && e.source === 'manual' && e.grams ? byName.get(e.name) : undefined;
    if (id) drunk.set(id, [...(drunk.get(id) ?? []), e]);
    else rest.push(e);
  }
  return { drunk, rest };
}

/** Premier nom libre : « Shaker », « Shaker 2 »… Deux shakers du même nom ne se distingueraient pas dans le journal. */
export function freeName(base: string, shakes: Pick<Recipe, 'name'>[]): string {
  let name = base;
  for (let i = 2; nameTaken(name, shakes); i++) name = `${base} ${i}`;
  return name;
}

export const nameTaken = (name: string, shakes: Pick<Recipe, 'name'>[]) =>
  shakes.some((s) => s.name.toLowerCase() === name.trim().toLowerCase());

const I = INGREDIENTS;
type Quick = Ingredient & { key: string };
const quick = (key: keyof typeof I, grams: number, lang: 'fr' | 'en', name: string = I[key][lang]): Quick => {
  const { kcal, protein, carbs, fat } = I[key];
  return { key, name, grams, kcal, protein, carbs, fat };
};

/** Ce qu'on met le plus souvent dans un shaker, avec une quantité de départ à corriger. */
export const quickItems = (lang: 'fr' | 'en'): Quick[] => [
  quick('whey', 30, lang, 'Whey'),
  quick('milk', 250, lang),
  { key: 'water', name: lang === 'fr' ? 'Eau' : 'Water', grams: 250, kcal: 0, protein: 0, carbs: 0, fat: 0 },
  quick('banana', 120, lang, lang === 'fr' ? 'Banane' : 'Banana'),
  quick('oats', 40, lang),
  quick('peanutButter', 15, lang),
  quick('berries', 80, lang),
  quick('cocoa', 8, lang),
  quick('honey', 20, lang),
];
