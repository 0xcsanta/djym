/**
 * Repas de la semaine et liste de courses.
 *
 * On prévoit des plats (une part d'une recette, ou un aliment) sur les jours à venir. La liste de
 * courses en découle : une recette perso se cuisine en plat entier, donc on compte des plats, pas des parts.
 * Les recettes du catalogue sont écrites pour une part : on achète exactement les parts prévues.
 * Quand le repas est mangé, il passe dans le journal en un geste.
 * Gardé uniquement sur l'appareil, par compte : la liste marche donc sans réseau, au supermarché.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { addDays, weekStart } from '@/lib/feed';
import { localDay, MEALS, normalizeQuery, type Meal, type Per100 } from '@/lib/nutrition';
import { recipePer100, type Recipe } from '@/lib/recipes';

/** Ce qui est prévu, l'un ou l'autre : une recette (relue à chaque fois, elle peut changer) ou un aliment avec ses valeurs. */
export type Dish = { recipeId: string | null; food: (Per100 & { name: string }) | null };
export type PlanItem = Dish & { id: string; day: string; meal: Meal; grams: number; done: boolean };
export type NewPlanItem = Dish & { day: string; meal: Meal; grams: number };

const MAX_ITEMS = 400;
const KEEP_DAYS = 14;

/** Les 7 jours (AAAA-MM-JJ) de la semaine en cours, ou de la suivante. */
export function weekDays(now: Date, next: boolean): string[] {
  const monday = addDays(weekStart(now), next ? 7 : 0);
  return Array.from({ length: 7 }, (_, i) => localDay(addDays(monday, i)));
}

/** « Mercredi 23 décembre » */
export function dayName(day: string, lang: string): string {
  const s = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${day}T12:00:00`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Nom et valeurs actuelles d'un plat prévu. null si la recette a été supprimée. */
export function resolveDish(dish: Dish, recipes: Recipe[]): (Per100 & { name: string }) | null {
  if (dish.food) return dish.food;
  const r = recipes.find((x) => x.id === dish.recipeId);
  const p = r ? recipePer100(r.items, r.cookedGrams) : null;
  return r && p ? { name: r.name, ...p } : null;
}

/** Nombre de parts (à la demie près) d'une recette du catalogue. null pour le reste, compté en grammes. */
export function servings(dish: Dish, grams: number, recipes: Recipe[]): number | null {
  const r = dish.recipeId ? recipes.find((x) => x.id === dish.recipeId) : undefined;
  return r?.serving && r.cookedGrams > 0 ? Math.max(0.5, Math.round((grams / r.cookedGrams) * 2) / 2) : null;
}

export const sameDish = (a: Dish & { meal: Meal }, b: Dish & { meal: Meal }) =>
  a.meal === b.meal && (a.recipeId ? a.recipeId === b.recipeId : !b.recipeId && a.food?.name === b.food?.name);

export const byMeal = (a: PlanItem, b: PlanItem) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal);

/** Un plat à cuisiner : parts prévues (en plats) et nombre de plats à faire. */
export type DishCount = { recipe: Recipe; planned: number; count: number };
export type ShoppingLine = { key: string; name: string; grams: number };

/**
 * Plats et ingrédients à acheter pour les repas donnés. `chosen` : nombre de plats réglé à la main
 * (par id de recette), sinon le nombre de plats entiers qui couvre les parts prévues.
 */
export function shopping(items: PlanItem[], recipes: Recipe[], chosen: Record<string, number>): { dishes: DishCount[]; lines: ShoppingLine[] } {
  const lines = new Map<string, ShoppingLine>();
  const add = (name: string, grams: number) => {
    if (!(grams > 0)) return;
    const key = normalizeQuery(name);
    const line = lines.get(key);
    if (line) line.grams += grams;
    else lines.set(key, { key, name, grams });
  };

  const dishes: DishCount[] = [];
  for (const recipe of recipes) {
    const grams = items.reduce((a, it) => a + (it.recipeId === recipe.id ? it.grams : 0), 0);
    if (!grams || !(recipe.cookedGrams > 0)) continue;
    const planned = recipe.serving ? Math.round((grams / recipe.cookedGrams) * 2) / 2 : grams / recipe.cookedGrams;
    // 3 parts d'un tiers arrondies au gramme peuvent dépasser le plat d'un rien : pas un deuxième plat pour ça
    const count = chosen[recipe.id] ?? (recipe.serving ? planned : Math.max(1, Math.ceil(planned - 0.05)));
    dishes.push({ recipe, planned, count });
    for (const it of recipe.items) add(it.name, it.grams * count);
  }
  for (const it of items) if (it.food) add(it.food.name, it.grams);

  return { dishes, lines: [...lines.values()].sort((a, b) => a.name.localeCompare(b.name)) };
}

type Week = { dishes: Record<string, number>; bought: Record<string, number> };
/** Grammes par ingrédient. */
export type Tweak = Record<string, number>;
export type Extra = { id: string; text: string; checked: boolean };

type State = {
  userId: string | null;
  items: PlanItem[];
  /** par semaine (lundi) : nombre de plats réglé à la main, et grammes déjà dans le panier par ingrédient */
  weeks: Record<string, Week>;
  /** articles ajoutés à la main, hors recettes */
  extras: Extra[];
  /** recettes du catalogue mises en favori (id sans préfixe), la dernière ajoutée en premier */
  favorites: string[];
  toggleFavorite: (userId: string, id: string) => void;
  /** quantités changées dans une recette du catalogue (par id de plat) : grammes pour une part, seulement ceux qui diffèrent */
  tweaks: Record<string, Tweak>;
  /** `ratio` : nouveau poids d'une part / ancien. Les repas déjà prévus suivent, pour garder le même nombre de parts. */
  setTweak: (userId: string, recipeId: string, tweak: Tweak | null, ratio: number) => void;
  add: (userId: string, items: NewPlanItem[]) => void;
  remove: (ids: string[]) => void;
  setGrams: (ids: string[], grams: number) => void;
  setDone: (id: string) => void;
  setDishes: (userId: string, week: string, recipeId: string, count: number) => void;
  /** `grams` : quantité mise dans le panier, ou null pour décocher */
  setBought: (userId: string, week: string, key: string, grams: number | null) => void;
  addExtra: (userId: string, text: string) => void;
  toggleExtra: (id: string) => void;
  clearExtras: () => void;
};

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const EMPTY_WEEK: Week = { dishes: {}, bought: {} };
const BLANK: Pick<State, 'items' | 'weeks' | 'extras' | 'favorites' | 'tweaks'> = { items: [], weeks: {}, extras: [], favorites: [], tweaks: {} };

export const useMealPlan = create<State>()(
  persist(
    (set, get) => {
      /** Contenu du compte donné : celui d'un autre compte n'est jamais repris. */
      const mine = (userId: string): typeof BLANK => {
        const { items, weeks, extras, favorites, tweaks } = get().userId === userId ? get() : BLANK;
        return { items, weeks, extras, favorites, tweaks };
      };
      const setWeek = (userId: string, week: string, change: (w: Week) => Week) => {
        const st = mine(userId);
        set({ ...st, userId, weeks: { ...st.weeks, [week]: change(st.weeks[week] ?? EMPTY_WEEK) } });
      };
      return {
        userId: null,
        items: [],
        weeks: {},
        extras: [],
        favorites: [],
        tweaks: {},

        setTweak: (userId, recipeId, tweak, ratio) => {
          const st = mine(userId);
          const tweaks = { ...st.tweaks };
          if (tweak) tweaks[recipeId] = tweak;
          else delete tweaks[recipeId];
          set({
            ...st,
            userId,
            tweaks,
            items: st.items.map((it) => (it.recipeId === recipeId ? { ...it, grams: it.grams * ratio } : it)),
          });
        },
        toggleFavorite: (userId, id) => {
          const st = mine(userId);
          const rest = st.favorites.filter((x) => x !== id);
          set({ ...st, userId, favorites: rest.length < st.favorites.length ? rest : [id, ...rest] });
        },
        add: (userId, items) => {
          const st = mine(userId);
          const oldest = localDay(addDays(new Date(), -KEEP_DAYS));
          set({
            ...st,
            userId,
            items: [...st.items.filter((it) => it.day >= oldest), ...items.map((it) => ({ ...it, id: newId(), done: false }))].slice(-MAX_ITEMS),
            weeks: Object.fromEntries(Object.entries(st.weeks).filter(([week]) => week >= oldest)),
          });
        },
        remove: (ids) => set((st) => ({ items: st.items.filter((it) => !ids.includes(it.id)) })),
        setGrams: (ids, grams) => set((st) => ({ items: st.items.map((it) => (ids.includes(it.id) ? { ...it, grams } : it)) })),
        setDone: (id) => set((st) => ({ items: st.items.map((it) => (it.id === id ? { ...it, done: true } : it)) })),

        setDishes: (userId, week, recipeId, count) =>
          setWeek(userId, week, (w) => ({ ...w, dishes: { ...w.dishes, [recipeId]: count } })),
        setBought: (userId, week, key, grams) =>
          setWeek(userId, week, (w) => {
            const bought = { ...w.bought };
            if (grams === null) delete bought[key];
            else bought[key] = grams;
            return { ...w, bought };
          }),

        addExtra: (userId, text) => {
          const st = mine(userId);
          set({ ...st, userId, extras: [...st.extras, { id: newId(), text: text.trim().slice(0, 80), checked: false }].slice(-100) });
        },
        toggleExtra: (id) => set((st) => ({ extras: st.extras.map((e) => (e.id === id ? { ...e, checked: !e.checked } : e)) })),
        clearExtras: () => set((st) => ({ extras: st.extras.filter((e) => !e.checked) })),
      };
    },
    {
      name: 'djym-meal-plan',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, items, weeks, extras, favorites, tweaks }) => ({ userId, items, weeks, extras, favorites, tweaks }),
    },
  ),
);

const NO_ITEMS: PlanItem[] = [];
const NO_EXTRAS: Extra[] = [];
const NO_FAVORITES: string[] = [];
const NO_TWEAKS: Record<string, Tweak> = {};

/** Repas prévus du compte connecté uniquement. */
export function usePlanItems(userId: string | undefined): PlanItem[] {
  return useMealPlan((s) => (userId && s.userId === userId ? s.items : NO_ITEMS));
}
export function useWeekChoices(userId: string | undefined, week: string) {
  return useMealPlan((s) => (userId && s.userId === userId ? (s.weeks[week] ?? EMPTY_WEEK) : EMPTY_WEEK));
}
export function useExtras(userId: string | undefined): Extra[] {
  return useMealPlan((s) => (userId && s.userId === userId ? s.extras : NO_EXTRAS));
}
/** Recettes favorites (id du catalogue) du compte connecté. */
export function useFavorites(userId: string | undefined): string[] {
  return useMealPlan((s) => (userId && s.userId === userId ? s.favorites : NO_FAVORITES));
}
/** Quantités que le compte connecté a changées dans le catalogue. */
export function useTweaks(userId: string | undefined): Record<string, Tweak> {
  return useMealPlan((s) => (userId && s.userId === userId ? s.tweaks : NO_TWEAKS));
}
