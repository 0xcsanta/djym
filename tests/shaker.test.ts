import { INGREDIENTS } from '@/constants/meal-ingredients';
import type { MealEntry } from '@/lib/nutrition';
import { fromRow, rawGrams, toRow, type Recipe } from '@/lib/recipes';
import { freeName, nameTaken, quickItems, shakeEntry, splitShakes } from '@/lib/shakes';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({ setItem: jest.fn(), getItem: jest.fn(), removeItem: jest.fn() }));

const pick = (...keys: string[]) => quickItems('fr').filter((q) => keys.includes(q.key));
const items = pick('whey', 'milk', 'banana');
const shake: Recipe = { id: 's1', name: 'Shaker', items, cookedGrams: rawGrams(items), shake: true };
const logged = (id: string, over: Partial<MealEntry> = {}): MealEntry => ({ ...shakeEntry(shake, '2027-01-01'), id, ...over });

test('un shaker compte la somme de ses ingrédients', () => {
  const e = shakeEntry(shake, '2027-01-01');
  // whey 30 g : 120 kcal ; lait 250 g : 117,5 ; banane 120 g : 108,6
  expect(e.kcal).toBeCloseTo(346.1, 1);
  expect(e.protein).toBeCloseTo(24 + 8.5 + 1.3, 1);
  expect(e).toMatchObject({ grams: 400, meal: 'snack', eatenOn: '2027-01-01', source: 'manual' });
});

test('la marque « shaker » survit à l’aller-retour avec la base, et une recette ne la reçoit pas', () => {
  const back = (r: Recipe) => fromRow({ id: r.id, ...toRow(r) });
  expect(back(shake).shake).toBe(true);
  expect(back(shake).items[0]).toEqual({ name: 'Whey', grams: 30, kcal: 400, protein: 80, carbs: 6, fat: 6 });
  const { shake: _, ...recipe } = shake;
  expect(back(recipe).shake).toBeUndefined();
});

test('plusieurs shakers le même jour sont regroupés, le reste va aux repas', () => {
  const entries = [
    logged('a'),
    logged('b'),
    logged('dîner', { meal: 'dinner' }),
    logged('complément', { grams: null }),
    logged('pomme', { name: 'Pomme' }),
  ];
  const { drunk, rest } = splitShakes(entries, [shake]);
  expect(drunk.get('s1')?.map((e) => e.id)).toEqual(['a', 'b']);
  expect(rest.map((e) => e.id)).toEqual(['dîner', 'complément', 'pomme']);
  // shaker supprimé : ses lignes restent comptées, dans les collations
  expect(splitShakes(entries, []).rest).toHaveLength(5);
});

test('deux shakers ne portent pas le même nom', () => {
  expect(freeName('Shaker', [])).toBe('Shaker');
  expect(freeName('Shaker', [shake, { name: 'Shaker 2' }])).toBe('Shaker 3');
  expect(nameTaken(' shaker ', [shake])).toBe(true);
});

test('l’ajout rapide reprend les valeurs de la table', () => {
  for (const lang of ['fr', 'en'] as const)
    for (const q of quickItems(lang)) {
      expect(q.grams).toBeGreaterThan(0);
      if (q.key !== 'water') expect(q.kcal).toBe(INGREDIENTS[q.key as keyof typeof INGREDIENTS].kcal);
    }
});
