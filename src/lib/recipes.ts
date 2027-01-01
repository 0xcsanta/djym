/**
 * Mes recettes : ingrédients pesés crus + poids du plat une fois cuit. En divisant l'un par l'autre
 * on obtient les valeurs pour 100 g du plat, et il suffit ensuite de peser sa part.
 * (Le poids change à la cuisson : l'eau s'évapore ou, pour le riz et les pâtes, s'ajoute.)
 * Rangées dans Supabase avec le consentement santé, copie sur l'appareil pour la lecture hors ligne.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { portion, sum, type Per100 } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';

/** Un ingrédient : grammes mis dans le plat et valeurs pour 100 g. */
export type Ingredient = Per100 & { name: string; grams: number };
export type Recipe = {
  id: string;
  name: string;
  items: Ingredient[];
  cookedGrams: number;
  /** recette du catalogue : écrite pour une part, comptée en parts et pas en grammes */
  serving?: true;
  /** shaker (src/lib/shakes.ts) : montré dans sa propre carte, pas parmi les recettes */
  shake?: true;
};
export const MAX_INGREDIENTS = 40;

const r1 = (n: number) => Math.round(n * 10) / 10;
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);

export const rawGrams = (items: Ingredient[]) => r1(items.reduce((a, it) => a + it.grams, 0));

/** Valeurs pour 100 g du plat cuit. null si le poids est absent ou impossible (plus de 900 kcal/100 g). */
export function recipePer100(items: Ingredient[], cookedGrams: number): Per100 | null {
  if (!items.length || !(cookedGrams > 0)) return null;
  const total = sum(items.map((it) => portion(it, it.grams)));
  const f = 100 / cookedGrams;
  const p = { kcal: r1(total.kcal * f), protein: r1(total.protein * f), carbs: r1(total.carbs * f), fat: r1(total.fat * f) };
  return p.kcal > 900 || p.protein + p.carbs + p.fat > 101 ? null : p;
}

type Row = { id: string; name: string; items: unknown; cooked_grams: number | string };
const COLUMNS = 'id, name, items, cooked_grams';

/** La marque « shaker » est rangée sur le premier ingrédient : la table n'a pas de colonne pour ça. */
const isShake = (items: unknown) => Array.isArray(items) && (items[0] as { shake?: unknown } | undefined)?.shake === true;

export const fromRow = (r: Row): Recipe => ({
  id: r.id,
  name: r.name,
  cookedGrams: num(r.cooked_grams),
  items: (Array.isArray(r.items) ? (r.items as Partial<Record<keyof Ingredient, unknown>>[]) : []).map((it) => ({
    name: String(it?.name ?? '?').slice(0, 120),
    grams: num(it?.grams),
    kcal: num(it?.kcal),
    protein: num(it?.protein),
    carbs: num(it?.carbs),
    fat: num(it?.fat),
  })),
  ...(isShake(r.items) ? { shake: true as const } : null),
});

export const toRow = ({ name, items, cookedGrams, shake }: Omit<Recipe, 'id'>): Omit<Row, 'id'> => ({
  name: name.trim().slice(0, 120),
  cooked_grams: r1(cookedGrams),
  items: items.slice(0, MAX_INGREDIENTS).map((it, i) => ({
    name: it.name.slice(0, 120),
    grams: r1(it.grams),
    kcal: r1(it.kcal),
    protein: r1(it.protein),
    carbs: r1(it.carbs),
    fat: r1(it.fat),
    ...(shake && i === 0 ? { shake: true } : null),
  })),
});

const byName = (a: Recipe, b: Recipe) => a.name.localeCompare(b.name);

export type RecipeError = 'limit' | 'consent' | 'offline';

type State = {
  userId: string | null;
  recipes: Recipe[];
  load: (userId: string) => Promise<boolean>;
  save: (userId: string, recipe: Omit<Recipe, 'id'> & { id: string | null }) => Promise<Recipe | RecipeError>;
  remove: (id: string) => Promise<boolean>;
  clear: () => void;
};

export const useRecipes = create<State>()(
  persist(
    (set, get) => ({
      userId: null,
      recipes: [],

      load: async (userId) => {
        if (get().userId !== userId) set({ userId, recipes: [] });
        const { data, error } = await supabase.from('recipes').select(COLUMNS);
        if (error) return false;
        set({ recipes: (data as Row[]).map(fromRow).sort(byName) });
        return true;
      },

      save: async (userId, { id, ...recipe }) => {
        const row = toRow(recipe);
        const query = id ? supabase.from('recipes').update(row).eq('id', id) : supabase.from('recipes').insert(row);
        const { data, error } = await query.select(COLUMNS).single();
        if (error || !data) {
          if (error?.message.includes('recipe_limit_reached')) return 'limit';
          return error?.message.includes('row-level security') ? 'consent' : 'offline';
        }
        const saved = fromRow(data as Row);
        set((st) => ({ userId, recipes: [...st.recipes.filter((r) => r.id !== saved.id), saved].sort(byName) }));
        return saved;
      },

      remove: async (id) => {
        const { error } = await supabase.from('recipes').delete().eq('id', id);
        if (error) return false;
        set((st) => ({ recipes: st.recipes.filter((r) => r.id !== id) }));
        return true;
      },

      clear: () => set({ recipes: [] }),
    }),
    {
      name: 'djym-recipes',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, recipes }) => ({ userId, recipes }),
    },
  ),
);

const NONE: Recipe[] = [];

/** Recettes du compte connecté uniquement. */
export function useUserRecipes(userId: string | undefined): Recipe[] {
  return useRecipes((s) => (userId && s.userId === userId ? s.recipes : NONE));
}
