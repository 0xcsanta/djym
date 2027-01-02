/// <reference types="node" />
import { readdirSync, readFileSync } from 'fs';

import { INGREDIENTS, type IngredientKey } from '@/constants/meal-ingredients';
import { MEAL_PHOTOS } from '@/constants/meal-photos';
import { CATALOG } from '@/constants/meal-recipes';
import { catalog, catalogId, CATALOG_FILTERS, findRecipes, halves, piecesToBuy, tweakOf, unitCount, withTweak } from '@/lib/meal-catalog';
import { resolveDish, servings, shopping, useMealPlan, type PlanItem } from '@/lib/meal-plan';
import { portion, sum } from '@/lib/nutrition';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({ setItem: jest.fn(), getItem: jest.fn(), removeItem: jest.fn() }));

const all = catalog('fr');
const dish = (id: string) => all.find((e) => e.id === id)!.dish;
const planned = (id: string, parts: number, day = '2026-12-30'): PlanItem => ({
  id: `${id}-${day}`, day, meal: 'lunch', done: false, food: null, recipeId: dish(id).id, grams: dish(id).cookedGrams * parts,
});

test('les valeurs des ingrédients sont celles de la table Ciqual', () => {
  const sql = readFileSync('supabase/migrations/20261220221000_seed_foods.sql', 'utf8');
  for (const [key, it] of Object.entries(INGREDIENTS)) {
    if (!it.code) continue;
    const line = sql.match(new RegExp(`^\\(${it.code},.*',([0-9.,null]+)\\)[,;]?`, 'm'));
    const [kcal, protein, carbs, , fat] = line![1].split(',').map(Number);
    for (const [mine, theirs] of [[it.kcal, kcal], [it.protein, protein], [it.carbs, carbs], [it.fat, fat]])
      expect([key, Math.abs(mine - theirs) <= 0.051]).toEqual([key, true]);
  }
});

test('chaque recette est complète dans les deux langues', () => {
  expect(new Set(CATALOG.map((r) => r.id)).size).toBe(CATALOG.length);
  for (const lang of [0, 1]) expect(new Set(CATALOG.map((r) => r.name[lang])).size).toBe(CATALOG.length);
  for (const r of CATALOG) {
    expect(r.steps[0].length).toBeGreaterThan(0);
    expect([r.id, r.steps[1].length]).toEqual([r.id, r.steps[0].length]);
    expect(Object.values(r.items).every((g) => g > 0 && g <= 500)).toBe(true);
  }
});

test('calories plausibles, égales à la somme des ingrédients', () => {
  for (const e of all) {
    const direct = sum((Object.keys(e.recipe.items) as IngredientKey[]).map((k) => portion(INGREDIENTS[k], e.recipe.items[k]!)));
    expect([e.id, Math.abs(direct.kcal - e.totals.kcal) < 1]).toEqual([e.id, true]);
    const [min, max] = e.recipe.meal === 'main' ? [350, 900] : e.recipe.meal === 'breakfast' ? [250, 700] : [120, 1000];
    expect([e.id, Math.round(e.totals.kcal), e.totals.kcal >= min && e.totals.kcal <= max]).toEqual([e.id, Math.round(e.totals.kcal), true]);
  }
});

test('recherche et filtres', () => {
  expect(findRecipes(all, 'POULET riz', 'main', []).some((e) => e.id === 'chicken-rice-broccoli')).toBe(true);
  expect(findRecipes(all, 'oeuf', 'all', []).length).toBeGreaterThan(5);
  expect(findRecipes(all, 'xyz', 'all', [])).toEqual([]);
  for (const f of CATALOG_FILTERS) expect([f, findRecipes(all, '', 'all', [f]).length >= 10]).toEqual([f, true]);
  expect(findRecipes(all, '', 'all', ['veggie']).some((e) => e.recipe.items.chicken || e.recipe.items.tuna || e.recipe.items.ham)).toBe(false);
});

test('planning et liste de courses : exactement les parts prévues, ingrédients regroupés', () => {
  const items = [planned('tuna-tomato-pasta', 1), planned('tuna-tomato-pasta', 1.5, '2026-12-31'), planned('bolognese', 1)];
  const recipes = all.map((e) => e.dish);
  expect(servings(items[1], items[1].grams, recipes)).toBe(1.5);
  expect(resolveDish(items[0], recipes)?.name).toBe('Pâtes thon-tomate');
  const { dishes, lines } = shopping(items, recipes, {});
  expect(dishes.map((d) => [catalogId(d.recipe.id), d.planned, d.count])).toEqual(expect.arrayContaining([['tuna-tomato-pasta', 2.5, 2.5], ['bolognese', 1, 1]]));
  expect(lines.find((l) => l.name === INGREDIENTS.pasta.fr)?.grams).toBeCloseTo(90 * 3.5);
  expect(lines.find((l) => l.name === INGREDIENTS.tuna.fr)?.grams).toBeCloseTo(110 * 2.5);
});

test('quantités à la pièce', () => {
  expect(unitCount('egg', 165)).toEqual({ unit: 'piece', n: 3 });
  expect(unitCount('avocado', 70)).toEqual({ unit: 'piece', n: 0.5 });
  expect(unitCount('apple', 120)).toBeNull();
  expect(unitCount('rice', 80)).toBeNull();
  expect([0.5, 1, 1.5, 2].map(halves)).toEqual(['½', '1', '1 ½', '2']);
  const { lines } = shopping([planned('shakshuka', 1.5)], [dish('shakshuka')], {});
  const eggs = lines.find((l) => l.name === INGREDIENTS.egg.fr)!;
  expect(piecesToBuy(eggs.key, eggs.grams)).toBe(5);
});

test('chaque photo a ses deux fichiers, un auteur et une licence libre, et sert à une recette', () => {
  const ids = new Set(CATALOG.map((r) => r.id));
  const files = readdirSync('public/recipes').sort();
  const photos = Object.entries(MEAL_PHOTOS);
  expect(photos.length).toBeGreaterThan(100);
  for (const [id, p] of photos) {
    expect(ids.has(id)).toBe(true);
    expect(p!.by.length).toBeGreaterThan(1);
    expect(p!.license).toMatch(/^(CC0|Public domain|CC BY(-SA)? \d\.\d)$/);
    expect(p!.page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  }
  expect(files).toEqual(photos.flatMap(([id]) => [`${id}.webp`, `${id}-s.webp`]).sort());
});

test('quantités changées : calories, filtres, repas prévus et courses suivent', () => {
  const entry = all.find((e) => e.id === 'tuna-tomato-pasta')!;
  const { items } = entry.recipe;
  const same = Object.fromEntries(Object.entries(items)) as Record<string, number>;
  expect(tweakOf(entry.recipe, same)).toBeNull();

  const tweak = tweakOf(entry.recipe, { ...same, pasta: items.pasta! + 50, tuna: 0 })!;
  expect(tweak).toEqual({ pasta: items.pasta! + 50, tuna: 0 });
  const mine = withTweak(entry, 'fr', tweak);
  const diff = portion(INGREDIENTS.pasta, 50).kcal - portion(INGREDIENTS.tuna, items.tuna!).kcal;
  expect(Math.abs(mine.totals.kcal - entry.totals.kcal - diff)).toBeLessThan(1.5);
  // sans le thon, plus de poisson dans le plat
  expect([entry.tags.has('veggie'), mine.tags.has('veggie')]).toEqual([false, true]);

  const plan = useMealPlan.getState();
  plan.add('moi', [{ day: '2099-01-01', meal: 'lunch', recipeId: entry.dish.id, food: null, grams: entry.dish.cookedGrams * 1.5 }]);
  plan.setTweak('moi', entry.dish.id, tweak, mine.dish.cookedGrams / entry.dish.cookedGrams);
  const after = useMealPlan.getState();
  expect(after.tweaks).toEqual({ [entry.dish.id]: tweak });
  expect(servings(after.items[0], after.items[0].grams, [mine.dish])).toBe(1.5);
  const { lines } = shopping(after.items, [mine.dish], {});
  expect(lines.find((l) => l.name === INGREDIENTS.pasta.fr)?.grams).toBeCloseTo((items.pasta! + 50) * 1.5);
  expect(lines.some((l) => l.name === INGREDIENTS.tuna.fr)).toBe(false);

  // retour aux quantités d'origine
  after.setTweak('moi', entry.dish.id, null, entry.dish.cookedGrams / mine.dish.cookedGrams);
  expect(useMealPlan.getState().tweaks).toEqual({});
  expect(useMealPlan.getState().items[0].grams).toBeCloseTo(entry.dish.cookedGrams * 1.5);
});
