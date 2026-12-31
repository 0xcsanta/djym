import { catalog } from '@/lib/meal-catalog';
import { useMealPlan } from '@/lib/meal-plan';
import type { Targets } from '@/lib/nutrition';
import { buildWeek, slotId, swapMeal, type Proposed, type Taken, type WeekFilter, type WeekInput } from '@/lib/week-plan';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({ setItem: jest.fn(), getItem: jest.fn(), removeItem: jest.fn() }));

const all = catalog('fr');
const days = Array.from({ length: 7 }, (_, i) => `2027-01-${String(4 + i).padStart(2, '0')}`);
const goal = (kcal: number, protein: number): Targets => ({ kcal, protein, fat: (kcal * 0.25) / 9, carbs: 0, low: kcal - 200, high: kcal + 200 });
const input = (over: Partial<WeekInput> = {}): WeekInput => ({
  all, days, meals: ['breakfast', 'lunch', 'dinner', 'snack'], hour: null, target: goal(2400, 125), taken: [], filters: [], favorites: [], seed: 1, ...over,
});
const total = (week: Proposed[], day: string, k: 'kcal' | 'protein' = 'kcal') =>
  week.filter((p) => p.day === day).reduce((a, p) => a + p.entry.totals[k] * p.parts, 0);

test('chaque jour tombe dans la fourchette de calories, avec assez de protéines', () => {
  const combos: WeekFilter[][] = [[], ['cheap'], ['fast'], ['veggie'], ['cheap', 'fast', 'veggie']];
  const report: string[] = [];
  for (const [kcal, protein] of [[1500, 110], [1900, 130], [2400, 125], [3000, 135], [3600, 150]])
    for (const filters of combos)
      for (let seed = 1; seed <= 4; seed++) {
        const week = buildWeek(input({ target: goal(kcal, protein), filters, seed }));
        expect(week.length).toBe(28);
        const gaps = days.map((d) => Math.abs(total(week, d) - kcal));
        const prot = Math.min(...days.map((d) => total(week, d, 'protein') / protein));
        if (Math.max(...gaps) > 200 || prot < (filters.length ? 0.65 : 0.85)) report.push(`${kcal} ${filters} ${seed}: jours ${days.map((d) => Math.round(total(week, d) - kcal))}, protéines ${prot.toFixed(2)}`);
      }
  expect(report).toEqual([]);
});

test('varié, mais on ne cuisine pas à chaque repas', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const week = buildWeek(input({ seed }));
    const ids = (meals: string[]) => new Set(week.filter((p) => meals.includes(p.meal)).map((p) => p.entry.id));
    expect(ids(['breakfast']).size).toBe(2);
    expect(ids(['snack']).size).toBe(2);
    expect(ids(['lunch', 'dinner']).size).toBeGreaterThanOrEqual(8);
    expect(ids(['lunch', 'dinner']).size).toBeLessThanOrEqual(10);
    // un plat resservi le lendemain midi est un plat qui se garde
    const at = new Map(week.map((p) => [slotId(p), p]));
    days.slice(1).forEach((d, i) => {
      const lunch = at.get(`${d} lunch`)!;
      if (lunch.entry === at.get(`${days[i]} dinner`)!.entry) expect(lunch.entry.recipe.prep).toBe(true);
    });
  }
  expect(buildWeek(input())).toEqual(buildWeek(input()));
  expect(buildWeek(input({ seed: 2 }))).not.toEqual(buildWeek(input()));
});

test('les critères sont respectés et les favoris passent devant', () => {
  const veggie = buildWeek(input({ filters: ['veggie', 'cheap'] }));
  expect(veggie.every((p) => p.entry.tags.has('veggie') && p.entry.tags.has('cheap'))).toBe(true);
  expect(buildWeek(input({ filters: ['fast'] })).every((p) => p.entry.recipe.min <= 15)).toBe(true);
  const favorites = ['shakshuka', 'bolognese', 'chicken-rice-broccoli'];
  let there = 0;
  for (let seed = 1; seed <= 10; seed++) there += favorites.filter((f) => buildWeek(input({ favorites, seed })).some((p) => p.entry.id === f)).length;
  expect(there).toBeGreaterThanOrEqual(25);
});

test('ne touche ni aux repas déjà prévus, ni à ceux qui sont passés, ni à ceux qu’on ne veut pas', () => {
  const taken: Taken[] = [{ day: days[1], meal: 'dinner', recipe: null, kcal: 1000, protein: 40, carbs: 100, fat: 40 }];
  const week = buildWeek(input({ taken, hour: 16, meals: ['lunch', 'dinner', 'snack'] }));
  const ids = week.map(slotId);
  expect(ids).not.toContain(`${days[1]} dinner`);
  expect(week.filter((p) => p.day === days[0]).map((p) => p.meal)).toEqual(['dinner', 'snack']);
  expect(week.some((p) => p.meal === 'breakfast')).toBe(false);
  // le petit-déjeuner garde son quart de la journée
  expect(Math.abs(total(week, days[2]) - 1800)).toBeLessThan(200);
  expect(Math.abs(total(week, days[1]) + 1000 - 1800)).toBeLessThan(250);
  expect(buildWeek(input({ days: [days[0]], hour: 23 }))).toEqual([]);
});

test('changer un seul repas', () => {
  const week = buildWeek(input());
  const slot = { day: days[3], meal: 'dinner' as const };
  const skip = [week.find((p) => slotId(p) === slotId(slot))!.entry.id];
  for (let i = 0; i < 8; i++) {
    const next = swapMeal(input(), week, slot, skip, i / 8)!;
    expect(next.entry.recipe.meal).toBe('main');
    expect(skip).not.toContain(next.entry.id);
    skip.push(next.entry.id);
    const after = week.map((p) => (slotId(p) === slotId(slot) ? next : p));
    expect(Math.abs(total(after, days[3]) - 2400)).toBeLessThan(250);
  }
  expect(swapMeal(input(), week, slot, all.map((e) => e.id), 0)).toBeNull();
});

test('favoris : gardés avec le planning, jamais repris d’un autre compte', () => {
  const plan = useMealPlan.getState();
  plan.toggleFavorite('a', 'shakshuka');
  plan.toggleFavorite('a', 'bolognese');
  plan.add('a', [{ day: days[0], meal: 'lunch', recipeId: 'cat:bolognese', food: null, grams: 400 }]);
  plan.addExtra('a', 'café');
  expect(useMealPlan.getState()).toMatchObject({ favorites: ['bolognese', 'shakshuka'], items: [{ recipeId: 'cat:bolognese' }] });
  plan.toggleFavorite('a', 'shakshuka');
  expect(useMealPlan.getState().favorites).toEqual(['bolognese']);
  plan.toggleFavorite('b', 'chicken-wraps');
  expect(useMealPlan.getState()).toMatchObject({ userId: 'b', favorites: ['chicken-wraps'], items: [], extras: [] });
});
