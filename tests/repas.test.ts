import { COMMON_FOODS } from '@/constants/common-foods';
import { fuzzyCommon, parseMeal, type TextLang } from '@/lib/meal-text';

const code = (name: string) => COMMON_FOODS.find(([fr]) => fr.split('|').includes(name))![2];
/** [nom affiché, grammes, code Ciqual] */
const read = (text: string, lang: TextLang = 'fr') => parseMeal(text, lang).map((i) => [i.name, i.grams, i.code]);

test('l’exemple de départ : 1 banane, 1 steak de 300 g', () => {
  expect(read('1 banane, 1 steak de 300g')).toEqual([
    ['Banane', 120, code('banane')],
    ['Steak', 300, code('steak')],
  ]);
});

test('nombres, fractions et poids', () => {
  const grams = (t: string) => parseMeal(t, 'fr').map((i) => i.grams);
  expect(grams('une banane, deux bananes, ½ avocat, 1 1/2 pomme, 1 banane et demie, la moitié d’un avocat')).toEqual([120, 240, 70, 270, 180, 70]);
  expect(grams('2 steaks de 150 g, 1,5 L d’eau, 25 cl de lait, 0,5 kg de fraises, riz 200')).toEqual([300, 1500, 250, 500, 200]);
  expect(grams('yaourt x3, 2 x yaourt, une grosse pomme')).toEqual([375, 250, 216]);
  expect(grams('fraises, 10 fraises')).toEqual([150, 120]);
});

test('mesures de cuisine', () => {
  expect(read('2 c. à s. de miel, une cuillère à café de miel, 1 verre d’eau, 4 carrés de chocolat, une part de pizza').map((x) => x.slice(0, 2))).toEqual([
    ['Miel', 42],
    ['Miel', 7],
    ['Eau', 200],
    ['Carrés de chocolat', 32],
    ['Pizza', 100],
  ]);
});

test('listes : virgules, lignes, « et », « avec », sans couper « pain au chocolat »', () => {
  expect(read('Ce midi : riz et poulet avec du beurre\nun pain au chocolat. Un café').map((x) => x[0])).toEqual(['Riz', 'Poulet', 'Beurre', 'Pain au chocolat', 'Café']);
});

test('cru ou cuit change les valeurs', () => {
  expect(read('100 g de riz cru, 100 g de riz')[0][2]).not.toBe(read('100 g de riz')[0][2]);
  expect(read('poulet grillé 150 g')[0][2]).not.toBe(read('poulet 150 g')[0][2]);
});

test('même mot, autre aliment selon la langue', () => {
  expect(read('raisin')[0][2]).toBe(code('raisin'));
  expect(read('raisins', 'en')[0][2]).toBe(code('raisin sec'));
  expect(read('thé')[0][2]).toBe(code('thé'));
  expect(read('a 10 oz steak and half an avocado', 'en')).toEqual([
    ['Steak', 284, code('steak')],
    ['Avocado', 70, code('avocat')],
  ]);
});

test('aliment inconnu du dictionnaire : la base cherchera, et le poids est à vérifier', () => {
  const [it] = parseMeal('une tarte aux poireaux', 'fr');
  expect(it).toMatchObject({ query: 'tarte poireau', exact: false, sure: false, grams: 100 });
});

test('fautes de frappe', () => {
  expect(fuzzyCommon('bannane')?.code).toBe(code('banane'));
  expect(fuzzyCommon('spagetti')?.code).toBe(code('pâtes'));
  expect(fuzzyCommon('lapin')?.code).not.toBe(code('pain'));
});

test('texte vide ou bizarre', () => {
  expect(parseMeal('', 'fr')).toEqual([]);
  expect(parseMeal('123, , !!, 50 g', 'fr')).toEqual([]);
  expect(parseMeal('banane, '.repeat(50), 'fr')).toHaveLength(20);
});
