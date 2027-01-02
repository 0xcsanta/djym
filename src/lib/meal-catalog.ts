/**
 * Catalogue de recettes : calories et macros de chaque part, filtres, recherche, et passage vers le planning.
 * Tout est dans l'app (src/constants/meal-recipes.ts) : rien à charger, marche sans réseau.
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { INGREDIENTS, type IngredientKey, type IngredientUnit } from '@/constants/meal-ingredients';
import { CATALOG, type CatalogRecipe } from '@/constants/meal-recipes';
import { useTweaks, type Tweak } from '@/lib/meal-plan';
import { normalizeQuery, portion, type Meal, type Totals } from '@/lib/nutrition';
import { rawGrams, recipePer100, useUserRecipes, type Recipe } from '@/lib/recipes';

export type CatalogFilter = 'quick' | 'cheap' | 'protein' | 'light' | 'hearty' | 'veggie' | 'raw' | 'prep';
export const CATALOG_FILTERS: CatalogFilter[] = ['quick', 'cheap', 'protein', 'light', 'hearty', 'veggie', 'raw', 'prep'];

type Lang = 'fr' | 'en';
export type CatalogEntry = {
  id: string;
  recipe: CatalogRecipe;
  name: string;
  more: string | null;
  steps: string[];
  /** même forme qu'une recette perso, pour le planning et la liste de courses : le « plat » est une part */
  dish: Recipe;
  /** une part */
  totals: Totals;
  tags: Set<CatalogFilter>;
  search: string;
  /** quantités changées par la personne */
  tweaked: boolean;
};

const PREFIX = 'cat:';
export const catalogId = (dishId: string | null) => (dishId?.startsWith(PREFIX) ? dishId.slice(PREFIX.length) : null);

/** Sans accents ni majuscules, et « œuf » se trouve en tapant « oeuf ». */
const searchable = (s: string) => normalizeQuery(s.replace(/œ/gi, 'oe'));

const keysOf = (r: CatalogRecipe) => Object.keys(r.items) as IngredientKey[];

function toEntry(recipe: CatalogRecipe, lang: Lang, tweak?: Tweak): CatalogEntry {
  const at = lang === 'en' ? 1 : 0;
  const keys = keysOf(recipe);
  const gramsOf = (k: IngredientKey) => tweak?.[k] ?? recipe.items[k] ?? 0;
  const items = keys.map((k) => {
    const { kcal, protein, carbs, fat } = INGREDIENTS[k];
    return { name: INGREDIENTS[k][lang], grams: gramsOf(k), kcal, protein, carbs, fat };
  });
  const dish: Recipe = { id: PREFIX + recipe.id, name: recipe.name[at], items, cookedGrams: rawGrams(items), serving: true };
  const per100 = recipePer100(items, dish.cookedGrams);
  const totals = portion(per100 ?? { kcal: 0, protein: 0, carbs: 0, fat: 0 }, dish.cookedGrams);

  const price = keys.reduce((a, k) => a + (gramsOf(k) / 1000) * INGREDIENTS[k].price, 0);
  const main = recipe.meal === 'main';
  const tags = new Set<CatalogFilter>();
  if (recipe.min <= 10) tags.add('quick');
  if (price <= (main ? 1.8 : 1)) tags.add('cheap');
  if (totals.protein >= (main ? 35 : 20)) tags.add('protein');
  if (totals.kcal < (main ? 500 : 300)) tags.add('light');
  if (totals.kcal >= (main ? 650 : 500)) tags.add('hearty');
  if (!keys.some((k) => INGREDIENTS[k].animal && gramsOf(k) > 0)) tags.add('veggie');
  if (recipe.raw) tags.add('raw');
  if (recipe.prep) tags.add('prep');

  return {
    id: recipe.id,
    recipe,
    name: dish.name,
    more: recipe.more?.[at] ?? null,
    steps: recipe.steps[at],
    dish,
    totals,
    tags,
    search: [dish.name, ...items.map((it) => it.name), recipe.more?.[at] ?? ''].map(searchable).join(' '),
    tweaked: !!tweak,
  };
}

const cache: Partial<Record<Lang, CatalogEntry[]>> = {};
/** Toutes les recettes, dans la langue de l'app. */
export const catalog = (lang: Lang): CatalogEntry[] => (cache[lang] ??= CATALOG.map((r) => toEntry(r, lang)));

/** La même recette avec d'autres quantités (grammes pour une part) : calories, macros et filtres sont recalculés. */
export const withTweak = (entry: CatalogEntry, lang: Lang, tweak: Tweak | null): CatalogEntry => toEntry(entry.recipe, lang, tweak ?? undefined);

/** Seulement ce qui diffère de la recette d'origine. null si tout est comme à l'origine. */
export function tweakOf(recipe: CatalogRecipe, grams: Tweak): Tweak | null {
  const changed = Object.entries(grams).filter(([k, g]) => Math.abs(g - (recipe.items[k as IngredientKey] ?? 0)) > 0.05);
  return changed.length ? Object.fromEntries(changed) : null;
}

/** Le catalogue avec les quantités changées par le compte connecté. */
export function useCatalog(userId: string | undefined): CatalogEntry[] {
  const lang = appLang(useTranslation().i18n.language);
  const tweaks = useTweaks(userId);
  return useMemo(() => catalog(lang).map((e) => (tweaks[e.dish.id] ? withTweak(e, lang, tweaks[e.dish.id]) : e)), [lang, tweaks]);
}

export const appLang = (language: string): Lang => (language.startsWith('en') ? 'en' : 'fr');

export function findRecipes(all: CatalogEntry[], query: string, meal: CatalogRecipe['meal'] | 'all', filters: CatalogFilter[]) {
  const words = searchable(query).split(' ').filter(Boolean);
  return all.filter(
    (e) => (meal === 'all' || e.recipe.meal === meal) && filters.every((f) => e.tags.has(f)) && words.every((w) => e.search.includes(w)),
  );
}

export const defaultMeal = (meal: CatalogRecipe['meal']): Meal => (meal === 'main' ? 'lunch' : meal);

/** Recettes perso + catalogue : tout ce qu'un repas prévu peut désigner. */
export function usePlanRecipes(userId: string | undefined): Recipe[] {
  const own = useUserRecipes(userId);
  const all = useCatalog(userId);
  return useMemo(() => [...own, ...all.map((e) => e.dish)], [own, all]);
}

/** Nombre d'unités (à la demie près) si ça tombe à peu près juste, sinon null : on donne alors juste les grammes. */
export function unitCount(key: IngredientKey, grams: number): { unit: IngredientUnit; n: number } | null {
  const { unit, each } = INGREDIENTS[key];
  if (!unit || !each) return null;
  const n = Math.round((grams / each) * 2) / 2;
  return n > 0 && Math.abs(n * each - grams) <= grams * 0.2 ? { unit, n } : null;
}

/** « ½ », « 2 », « 1 ½ » */
export const halves = (n: number) => `${n >= 1 ? Math.floor(n) : ''}${n >= 1 && n % 1 ? ' ' : ''}${n % 1 ? '½' : ''}`;

const PIECES = new Map<string, number>();
for (const it of Object.values(INGREDIENTS))
  if (it.unit === 'piece' && it.each) for (const name of [it.fr, it.en]) PIECES.set(normalizeQuery(name), it.each);

/** Au magasin, on achète 6 œufs, pas 330 g : nombre entier à prendre, ou null si ça ne se compte pas. */
export function piecesToBuy(key: string, grams: number): number | null {
  const each = PIECES.get(key);
  return each ? Math.max(1, Math.ceil(grams / each - 0.1)) : null;
}

/** « 15 min », « 2 h 30 » */
export function cookTime(t: ReturnType<typeof useTranslation>['t'], min: number): string {
  return min < 60
    ? t('nutrition.catalog.minutes', { n: min })
    : t('nutrition.catalog.hours', { h: Math.floor(min / 60), m: String(min % 60).padStart(2, '0') });
}
