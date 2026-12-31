/**
 * Semaine toute faite : remplit les repas libres avec des recettes du catalogue, au plus près de l'objectif du jour.
 *
 * - Chaque repas a sa part de la journée (SHARE). Les repas que la personne ne veut pas prévoir gardent la leur.
 * - Ce qui est déjà prévu ne bouge pas, et compte dans la journée.
 * - Pour cuisiner moins : 2 petits-déjeuners et 2 collations en alternance, et 2 soirs sur 3 le dîner resservi
 *   au déjeuner du lendemain (seulement les plats qui se gardent).
 * Tirage de départ au hasard, puis on ne garde que les changements qui améliorent la semaine. Même `seed` = même semaine.
 */
import type { CatalogEntry } from '@/lib/meal-catalog';
import { MEALS, type Meal, type Targets, type Totals } from '@/lib/nutrition';

export type WeekFilter = 'cheap' | 'fast' | 'veggie';
export const WEEK_FILTERS: WeekFilter[] = ['cheap', 'fast', 'veggie'];

export const SHARE: Record<Meal, number> = { breakfast: 0.25, lunch: 0.35, dinner: 0.3, snack: 0.1 };
const FAST_MIN = 15;
const MAX_PARTS = 3;
/** une demi-collation, oui ; cuisiner un demi-plat, non */
const minParts = (meal: Meal) => (meal === 'snack' ? 0.5 : 1);
const TRIES = 1500;

/** Un repas déjà prévu : il occupe sa place dans la journée. */
export type Taken = Totals & { day: string; meal: Meal; recipe: string | null };
export type Proposed = { day: string; meal: Meal; entry: CatalogEntry; parts: number };
export type WeekInput = {
  all: CatalogEntry[];
  /** jours à remplir, dans l'ordre */
  days: string[];
  meals: Meal[];
  /** heure actuelle si le premier jour est aujourd'hui : les repas passés ne sont pas proposés */
  hour: number | null;
  target: Targets;
  taken: Taken[];
  filters: WeekFilter[];
  favorites: string[];
  seed: number;
};

export const slotId = (s: { day: string; meal: Meal }) => `${s.day} ${s.meal}`;

/** Suite de nombres au hasard entre 0 et 1, toujours la même pour une même graine (mulberry32). */
function random(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Jusqu'à quelle heure on propose encore ce repas aujourd'hui. */
export const UNTIL: Record<Meal, number> = { breakfast: 11, lunch: 15, snack: 18, dinner: 22 };

export type DayNeed = { day: string; free: Meal[]; kcal: number; protein: number; fat: number };

/** Pour chaque jour : les repas à remplir, et ce qu'il leur reste à apporter. */
export function dayNeeds({ days, meals, hour, target, taken }: Pick<WeekInput, 'days' | 'meals' | 'hour' | 'target' | 'taken'>): DayNeed[] {
  return days.map((day, i) => {
    const here = taken.filter((x) => x.day === day);
    const busy = new Set(here.map((x) => x.meal));
    const free = MEALS.filter((m) => meals.includes(m) && !busy.has(m) && !(i === 0 && hour !== null && hour >= UNTIL[m]));
    const mine = free.reduce((a, m) => a + SHARE[m], 0);
    const covered = mine + [...busy].reduce((a, m) => a + SHARE[m], 0);
    // un repas déjà prévu très copieux n'oblige pas à sauter les autres
    const left = (goal: number, had: number) => Math.max(goal * mine * 0.6, goal * covered - had);
    const had = (k: keyof Totals) => here.reduce((a, x) => a + x[k], 0);
    return { day, free, kcal: left(target.kcal, had('kcal')), protein: left(target.protein, had('protein')), fat: left(target.fat, had('fat')) };
  });
}

const over = (x: number, limit: number) => Math.max(0, x - limit);

/** Écart d'une journée avec ce qu'elle doit apporter : calories d'abord, puis protéines, lipides et équilibre des repas. */
function dayCost(need: DayNeed, picks: { meal: Meal; entry: CatalogEntry; parts: number }[]): number {
  const total = (k: keyof Totals) => picks.reduce((a, p) => a + p.entry.totals[k] * p.parts, 0);
  const share = need.free.reduce((a, m) => a + SHARE[m], 0);
  const gap = Math.abs(total('kcal') / need.kcal - 1);
  let cost = 25 * over(gap, 0.03) + 60 * over(gap, 0.08);
  cost += 12 * over(1 - total('protein') / need.protein, 0.03);
  cost += 4 * over(total('protein') / need.protein, 1.25);
  cost += 3 * over(total('fat') / need.fat, 1.35);
  for (const p of picks) {
    const slot = (need.kcal * SHARE[p.meal]) / share;
    cost += 0.6 * Math.abs((p.entry.totals.kcal * p.parts) / slot - 1) + 0.15 * Math.abs(p.parts - 1);
  }
  return cost;
}

/** Les parts (à la demie) qui rapprochent le plus la journée de son besoin. */
function bestParts(need: DayNeed, dishes: { meal: Meal; entry: CatalogEntry }[]): { cost: number; parts: number[] } {
  const share = need.free.reduce((a, m) => a + SHARE[m], 0);
  const options = dishes.map(({ meal, entry }) => {
    const ideal = (need.kcal * SHARE[meal]) / share / entry.totals.kcal;
    const low = Math.min(MAX_PARTS, Math.max(minParts(meal), Math.floor(ideal * 2) / 2));
    return low < MAX_PARTS ? [low, low + 0.5] : [low];
  });
  let best = { cost: Infinity, parts: [] as number[] };
  const walk = (parts: number[]) => {
    if (parts.length === dishes.length) {
      const cost = dayCost(need, dishes.map((d, i) => ({ ...d, parts: parts[i] })));
      if (cost < best.cost) best = { cost, parts };
      return;
    }
    for (const n of options[parts.length]) walk([...parts, n]);
  };
  walk([]);
  return best;
}

function pools({ all, filters }: Pick<WeekInput, 'all' | 'filters'>) {
  const ok = all.filter((e) => filters.every((f) => (f === 'fast' ? e.recipe.min <= FAST_MIN : e.tags.has(f))));
  const of = (meal: CatalogEntry['recipe']['meal']) => ok.filter((e) => e.recipe.meal === meal);
  return { breakfast: of('breakfast'), main: of('main'), keeps: of('main').filter((e) => e.recipe.prep), snack: of('snack') };
}

/** Une recette et les repas où elle revient. */
type Group = { pool: CatalogEntry[]; at: { d: number; meal: Meal }[]; entry: CatalogEntry };

export function buildWeek(input: WeekInput): Proposed[] {
  const { favorites, seed, taken } = input;
  const rand = random(seed);
  const any = (pool: CatalogEntry[]) => pool[Math.floor(rand() * pool.length)];
  const needs = dayNeeds(input);
  const pool = pools(input);

  const groups: Group[] = [];
  const group = (from: CatalogEntry[], at: Group['at']) => at.length && from.length && groups.push({ pool: from, at, entry: any(from) });
  const has = (d: number, meal: Meal) => !!needs[d]?.free.includes(meal);
  for (const meal of ['breakfast', 'snack'] as const)
    for (const odd of [0, 1]) group(pool[meal], needs.flatMap((_, d) => (d % 2 === odd && has(d, meal) ? [{ d, meal }] : [])));
  // assez de plats qui se gardent pour ne pas servir toujours les mêmes, sinon chaque repas est cuisiné à part
  const reheated = new Set<number>();
  needs.forEach((_, d) => {
    if (has(d, 'lunch') && !reheated.has(d)) group(pool.main, [{ d, meal: 'lunch' }]);
    if (!has(d, 'dinner')) return;
    const twice = d % 3 !== 2 && has(d + 1, 'lunch') && pool.keeps.length >= 3;
    if (twice) reheated.add(d + 1);
    group(twice ? pool.keeps : pool.main, [{ d, meal: 'dinner' as const }, ...(twice ? [{ d: d + 1, meal: 'lunch' as const }] : [])]);
  });

  const before = new Set(taken.map((x) => x.recipe));
  const dishesOf = (d: number) =>
    groups.flatMap((g) => g.at.filter((s) => s.d === d).map((s) => ({ meal: s.meal, entry: g.entry })));
  const costs = needs.map((n, d) => bestParts(n, dishesOf(d)).cost);

  /** Variété, courses pas trop longues, et favoris d'abord. */
  const weekCost = () => {
    const seen = new Set(before);
    const shop = new Set<string>();
    const arts = new Map<string, number>();
    let cost = 0;
    for (const { entry } of groups) {
      if (seen.has(entry.id)) cost += 3;
      else if (favorites.includes(entry.id)) cost -= 2;
      seen.add(entry.id);
      const n = arts.get(entry.recipe.art) ?? 0;
      if (entry.recipe.meal === 'main') cost += 0.25 * n;
      arts.set(entry.recipe.art, n + 1);
      for (const k of Object.keys(entry.recipe.items)) shop.add(k);
    }
    return cost + 0.05 * shop.size;
  };

  let week = weekCost();
  for (let i = 0; i < TRIES && groups.length; i++) {
    const g = groups[Math.floor(rand() * groups.length)];
    const old = g.entry;
    g.entry = any(g.pool);
    if (g.entry === old) continue;
    const touched = [...new Set(g.at.map((s) => s.d))];
    const next = touched.map((d) => bestParts(needs[d], dishesOf(d)).cost);
    const nextWeek = weekCost();
    const gain = touched.reduce((a, d, j) => a + costs[d] - next[j], 0) + week - nextWeek;
    if (gain > 0) {
      touched.forEach((d, j) => (costs[d] = next[j]));
      week = nextWeek;
    } else g.entry = old;
  }

  return needs.flatMap((need, d) => {
    const dishes = dishesOf(d);
    const { parts } = bestParts(need, dishes);
    return dishes
      .map((dish, i) => ({ day: need.day, ...dish, parts: parts[i] }))
      .sort((a, b) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal));
  });
}

/**
 * Une autre recette pour un seul repas : tirée parmi les plus proches du besoin de la journée, les autres repas
 * ne bougent pas. `skip` : recettes déjà refusées pour ce repas. null s'il n'y a plus rien d'autre.
 */
export function swapMeal(input: WeekInput, week: Proposed[], slot: { day: string; meal: Meal }, skip: string[], roll: number): Proposed | null {
  const need = dayNeeds(input).find((n) => n.day === slot.day);
  if (!need) return null;
  const pool = pools(input);
  const others = week.filter((p) => p.day === slot.day && p.meal !== slot.meal);
  const used = new Set(week.map((p) => p.entry.id));
  const from = pool[slot.meal === 'lunch' || slot.meal === 'dinner' ? 'main' : slot.meal].filter((e) => !skip.includes(e.id));
  const fresh = from.filter((e) => !used.has(e.id));
  const ranked = (fresh.length ? fresh : from)
    .map((entry) => {
      let best = { cost: Infinity, parts: 1 };
      for (let parts = minParts(slot.meal); parts <= MAX_PARTS; parts += 0.5) {
        const cost = dayCost(need, [...others, { meal: slot.meal, entry, parts }]);
        if (cost < best.cost) best = { cost, parts };
      }
      return { entry, parts: best.parts, cost: best.cost - (input.favorites.includes(entry.id) ? 2 : 0) };
    })
    .sort((a, b) => a.cost - b.cost)
    .slice(0, 6);
  const chosen = ranked[Math.floor(roll * ranked.length)];
  return chosen ? { ...slot, entry: chosen.entry, parts: chosen.parts } : null;
}
