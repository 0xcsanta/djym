/**
 * Ingrédients du catalogue de recettes. Valeurs pour 100 g de la table Ciqual 2020 de l'ANSES (code à côté, vérifié par
 * tests/recettes.test.ts), sauf la whey : poudre courante à 80 % de protéines, comme dans les compléments.
 * Les poids sont ceux qu'on achète et qu'on pèse avant cuisson, sans peau ni noyau.
 * `price` : ordre de grandeur en euros au kilo, estimé à la main. Sert seulement au filtre « Petit budget », jamais affiché.
 */
import type { Per100 } from '@/lib/nutrition';

export type IngredientUnit = 'piece' | 'slice' | 'spoon' | 'clove';
export type CatalogIngredient = Per100 & {
  fr: string;
  en: string;
  code: number | null;
  price: number;
  /** se compte aussi à la pièce, en tranches ou en cuillères à soupe : poids d'une */
  unit?: IngredientUnit;
  each?: number;
  /** viande ou poisson */
  animal?: boolean;
};

const define = <K extends string>(all: Record<K, CatalogIngredient>) => all;

export const INGREDIENTS = define({
  oats: { fr: 'Flocons d’avoine', en: 'Rolled oats', code: 9311, kcal: 367, protein: 13.3, carbs: 57.9, fat: 6.5, price: 2 },
  muesli: { fr: 'Muesli sans sucres ajoutés', en: 'Muesli, no added sugar', code: 32113, kcal: 400, protein: 10.7, carbs: 61.6, fat: 11, price: 6 },
  milk: { fr: 'Lait demi-écrémé', en: 'Semi-skimmed milk', code: 19041, kcal: 47, protein: 3.4, carbs: 4.8, fat: 1.6, price: 1.1 },
  quark: { fr: 'Fromage blanc 0 %', en: 'Fat-free quark', code: 19644, kcal: 49.4, protein: 8, carbs: 3.9, fat: 0, price: 3 },
  yogurt: { fr: 'Yaourt nature', en: 'Plain yogurt', code: 19593, kcal: 45.5, protein: 4, carbs: 2.6, fat: 1.5, price: 2, unit: 'piece', each: 125 },
  greek: { fr: 'Yaourt à la grecque', en: 'Greek-style yogurt', code: 19860, kcal: 113, protein: 3.3, carbs: 4.2, fat: 9.2, price: 4 },
  petitSuisse: { fr: 'Petits-suisses 0 %', en: 'Fat-free petit-suisse', code: 19663, kcal: 57, protein: 9.9, carbs: 3.8, fat: 0.2, price: 5, unit: 'piece', each: 60 },
  ricotta: { fr: 'Ricotta', en: 'Ricotta', code: 19585, kcal: 158, protein: 8.8, carbs: 4, fat: 11.9, price: 6 },
  creamCheese: { fr: 'Fromage à tartiner', en: 'Cream cheese spread', code: 12315, kcal: 255, protein: 5.4, carbs: 4.2, fat: 23.9, price: 8 },
  grated: { fr: 'Emmental râpé', en: 'Grated Emmental', code: 12118, kcal: 367, protein: 28.1, carbs: 0, fat: 28.6, price: 8 },
  mozzarella: { fr: 'Mozzarella', en: 'Mozzarella', code: 19590, kcal: 227, protein: 16.5, carbs: 0.8, fat: 17.7, price: 8 },
  feta: { fr: 'Feta', en: 'Feta', code: 12066, kcal: 285, protein: 15.1, carbs: 0.7, fat: 24.3, price: 11 },
  parmesan: { fr: 'Parmesan', en: 'Parmesan', code: 12120, kcal: 406, protein: 31.1, carbs: 0, fat: 31, price: 18 },
  cheddar: { fr: 'Cheddar', en: 'Cheddar', code: 12726, kcal: 399, protein: 24, carbs: 0, fat: 33.8, price: 10 },
  cream: { fr: 'Crème légère', en: 'Light cream', code: 19430, kcal: 194, protein: 2.6, carbs: 2.9, fat: 18.7, price: 4 },
  coconutMilk: { fr: 'Lait de coco', en: 'Coconut milk', code: 18041, kcal: 188, protein: 1.8, carbs: 3.4, fat: 18.4, price: 4.5 },
  butter: { fr: 'Beurre', en: 'Butter', code: 16400, kcal: 753, protein: 0.7, carbs: 0.9, fat: 82.9, price: 10 },
  oil: { fr: 'Huile d’olive', en: 'Olive oil', code: 17270, kcal: 900, protein: 0, carbs: 0, fat: 99.9, price: 9, unit: 'spoon', each: 10 },
  egg: { fr: 'Œufs', en: 'Eggs', code: 22000, kcal: 140, protein: 12.7, carbs: 0.3, fat: 9.8, price: 4.5, unit: 'piece', each: 55 },
  bread: { fr: 'Pain de mie complet', en: 'Wholemeal sliced bread', code: 7111, kcal: 262, protein: 8.5, carbs: 43.7, fat: 4.1, price: 3, unit: 'slice', each: 35 },
  wholeBread: { fr: 'Pain complet', en: 'Wholemeal bread', code: 7110, kcal: 244, protein: 8.4, carbs: 44.3, fat: 1.8, price: 4.5, unit: 'slice', each: 40 },
  baguette: { fr: 'Baguette', en: 'Baguette', code: 7001, kcal: 287, protein: 8.3, carbs: 58.3, fat: 1.4, price: 3.8 },
  englishMuffin: { fr: 'Muffins anglais complets', en: 'Wholemeal English muffins', code: 7256, kcal: 217, protein: 12.5, carbs: 32.9, fat: 1.9, price: 6, unit: 'piece', each: 65 },
  bun: { fr: 'Pains à burger', en: 'Burger buns', code: 7259, kcal: 293, protein: 9.1, carbs: 49.7, fat: 5.3, price: 5, unit: 'piece', each: 80 },
  tortilla: { fr: 'Tortillas de blé', en: 'Wheat tortillas', code: 7815, kcal: 327, protein: 8.3, carbs: 52.1, fat: 8.2, price: 5, unit: 'piece', each: 62 },
  pita: { fr: 'Pains pita', en: 'Pita breads', code: 7180, kcal: 259, protein: 7.5, carbs: 53, fat: 0.9, price: 5, unit: 'piece', each: 80 },
  buckwheatCrepe: { fr: 'Galettes de sarrasin', en: 'Buckwheat crepes', code: 23801, kcal: 164, protein: 6, carbs: 30.1, fat: 1.5, price: 6, unit: 'piece', each: 70 },
  riceCake: { fr: 'Galettes de riz soufflé', en: 'Rice cakes', code: 7352, kcal: 385, protein: 7.3, carbs: 80.5, fat: 3, price: 7, unit: 'piece', each: 9 },
  flour: { fr: 'Farine', en: 'Flour', code: 9436, kcal: 350, protein: 9, carbs: 73.7, fat: 1, price: 1.2 },
  semolina: { fr: 'Semoule fine', en: 'Fine semolina', code: 9610, kcal: 352, protein: 10.9, carbs: 71.6, fat: 1.2, price: 2 },
  rice: { fr: 'Riz (cru)', en: 'Rice (uncooked)', code: 9119, kcal: 353, protein: 7.7, carbs: 77.8, fat: 0.8, price: 2.5 },
  pasta: { fr: 'Pâtes (crues)', en: 'Pasta (uncooked)', code: 9810, kcal: 336, protein: 11.5, carbs: 65.8, fat: 1.8, price: 1.6 },
  couscous: { fr: 'Graines de couscous (crues)', en: 'Couscous (uncooked)', code: 9681, kcal: 365, protein: 12, carbs: 72.7, fat: 1.4, price: 2 },
  bulgur: { fr: 'Boulgour (cru)', en: 'Bulgur (uncooked)', code: 9690, kcal: 351, protein: 11.5, carbs: 66.8, fat: 1.7, price: 3.5 },
  quinoa: { fr: 'Quinoa (cru)', en: 'Quinoa (uncooked)', code: 9340, kcal: 358, protein: 13.2, carbs: 58.1, fat: 6.1, price: 6 },
  noodles: { fr: 'Nouilles aux œufs (crues)', en: 'Egg noodles (uncooked)', code: 9863, kcal: 371, protein: 11.9, carbs: 71, fat: 3, price: 5 },
  riceNoodles: { fr: 'Vermicelles de riz (crus)', en: 'Rice vermicelli (uncooked)', code: 9900, kcal: 365, protein: 7.4, carbs: 80.5, fat: 1, price: 5 },
  gnocchi: { fr: 'Gnocchis de pomme de terre', en: 'Potato gnocchi', code: 26264, kcal: 176, protein: 4.7, carbs: 35, fat: 1.4, price: 3.5 },
  potato: { fr: 'Pommes de terre', en: 'Potatoes', code: 4008, kcal: 80.5, protein: 2.2, carbs: 16.2, fat: 0.2, price: 1.6 },
  sweetPotato: { fr: 'Patates douces', en: 'Sweet potatoes', code: 4101, kcal: 86.3, protein: 1.5, carbs: 18.3, fat: 0.1, price: 3 },
  lentils: { fr: 'Lentilles vertes (sèches)', en: 'Green lentils (dry)', code: 20585, kcal: 327, protein: 25.1, carbs: 44.5, fat: 1.8, price: 3.5 },
  redLentils: { fr: 'Lentilles corail (sèches)', en: 'Red lentils (dry)', code: 20535, kcal: 328, protein: 27.7, carbs: 44.9, fat: 0.8, price: 4 },
  chickpeas: { fr: 'Pois chiches en boîte (égouttés)', en: 'Canned chickpeas (drained)', code: 20532, kcal: 122, protein: 6.7, carbs: 15, fat: 2.7, price: 3.5 },
  kidneyBeans: { fr: 'Haricots rouges en boîte (égouttés)', en: 'Canned kidney beans (drained)', code: 20524, kcal: 108, protein: 8.3, carbs: 13, fat: 1, price: 3.5 },
  whiteBeans: { fr: 'Haricots blancs en boîte (égouttés)', en: 'Canned white beans (drained)', code: 20511, kcal: 87, protein: 6.6, carbs: 10.9, fat: 0.4, price: 3.5 },
  corn: { fr: 'Maïs en boîte (égoutté)', en: 'Canned sweetcorn (drained)', code: 20066, kcal: 106, protein: 2.8, carbs: 18.4, fat: 1.7, price: 4.5 },
  chicken: { fr: 'Filets de poulet', en: 'Chicken breast', code: 36017, kcal: 110, protein: 23.4, carbs: 0, fat: 1.5, price: 11, animal: true },
  turkey: { fr: 'Escalopes de dinde', en: 'Turkey escalopes', code: 36304, kcal: 109, protein: 24.1, carbs: 0.5, fat: 1.2, price: 11, animal: true },
  turkeyHam: { fr: 'Blanc de dinde en tranches', en: 'Sliced turkey breast', code: 28964, kcal: 104, protein: 20.9, carbs: 1.3, fat: 1.7, price: 12, unit: 'slice', each: 30, animal: true },
  ham: { fr: 'Jambon blanc', en: 'Cooked ham', code: 28906, kcal: 119, protein: 20.3, carbs: 1, fat: 3.7, price: 12, unit: 'slice', each: 40, animal: true },
  beef: { fr: 'Steak haché 5 %', en: 'Lean minced beef (5% fat)', code: 6250, kcal: 130, protein: 21.9, carbs: 0.3, fat: 4.6, price: 13, animal: true },
  steak: { fr: 'Bavette de bœuf', en: 'Flank steak', code: 6212, kcal: 133, protein: 20.4, carbs: 0, fat: 5.7, price: 20, animal: true },
  stewBeef: { fr: 'Bœuf à mijoter', en: 'Stewing beef', code: 6231, kcal: 164, protein: 24, carbs: 0, fat: 7.5, price: 14, animal: true },
  porkFillet: { fr: 'Filet mignon de porc', en: 'Pork tenderloin', code: 28204, kcal: 123, protein: 21.2, carbs: 0.4, fat: 4.1, price: 12, animal: true },
  porkChop: { fr: 'Côtes de porc', en: 'Pork chops', code: 28100, kcal: 164, protein: 19.8, carbs: 0.4, fat: 9.3, price: 8, animal: true },
  sausage: { fr: 'Saucisses de volaille', en: 'Poultry frankfurters', code: 30131, kcal: 236, protein: 14, carbs: 1.8, fat: 18.9, price: 8, unit: 'piece', each: 35, animal: true },
  tuna: { fr: 'Thon au naturel (égoutté)', en: 'Tuna in water (drained)', code: 26039, kcal: 111, protein: 26.8, carbs: 0, fat: 0.4, price: 13, animal: true },
  sardines: { fr: 'Sardines à l’huile d’olive (égouttées)', en: 'Sardines in olive oil (drained)', code: 26040, kcal: 202, protein: 24.3, carbs: 1.1, fat: 11.2, price: 11, animal: true },
  mackerel: { fr: 'Maquereau à la moutarde en boîte', en: 'Canned mackerel in mustard sauce', code: 26096, kcal: 217, protein: 20.8, carbs: 1.1, fat: 14.2, price: 10, animal: true },
  salmon: { fr: 'Pavés de saumon', en: 'Salmon fillets', code: 26036, kcal: 194, protein: 20.5, carbs: 0, fat: 12.4, price: 22, animal: true },
  smokedSalmon: { fr: 'Saumon fumé', en: 'Smoked salmon', code: 26037, kcal: 178, protein: 22, carbs: 0.9, fat: 9.5, price: 28, animal: true },
  whiteFish: { fr: 'Lieu noir surgelé', en: 'Frozen pollock', code: 26047, kcal: 82.4, protein: 19.8, carbs: 0, fat: 0.4, price: 11, animal: true },
  fishSticks: { fr: 'Poisson pané surgelé', en: 'Frozen fish fingers', code: 26029, kcal: 162, protein: 11, carbs: 16.1, fat: 5.7, price: 6, animal: true },
  shrimp: { fr: 'Crevettes cuites', en: 'Cooked prawns', code: 10007, kcal: 93.8, protein: 19, carbs: 1.9, fat: 1.2, price: 15, animal: true },
  tofu: { fr: 'Tofu nature', en: 'Plain tofu', code: 20904, kcal: 148, protein: 13.4, carbs: 2.9, fat: 8.5, price: 8 },
  smokedTofu: { fr: 'Tofu fumé', en: 'Smoked tofu', code: 20912, kcal: 164, protein: 14.9, carbs: 2.9, fat: 9.5, price: 11 },
  whey: { fr: 'Whey (protéine en poudre)', en: 'Whey protein powder', code: null, kcal: 400, protein: 80, carbs: 6, fat: 6, price: 25 },
  broccoli: { fr: 'Brocoli surgelé', en: 'Frozen broccoli', code: 20204, kcal: 27, protein: 2.8, carbs: 1.6, fat: 0.4, price: 3 },
  greenBeans: { fr: 'Haricots verts surgelés', en: 'Frozen green beans', code: 20070, kcal: 34, protein: 2, carbs: 4.3, fat: 0.2, price: 2.5 },
  peas: { fr: 'Petits pois surgelés', en: 'Frozen peas', code: 20084, kcal: 75, protein: 5.9, carbs: 8.8, fat: 0.4, price: 3 },
  spinach: { fr: 'Épinards surgelés', en: 'Frozen spinach', code: 20083, kcal: 25, protein: 2.9, carbs: 0.9, fat: 0.5, price: 2.5 },
  cauliflower: { fr: 'Chou-fleur surgelé', en: 'Frozen cauliflower', code: 20082, kcal: 26, protein: 2.1, carbs: 2.6, fat: 0.4, price: 3 },
  wokVeg: { fr: 'Légumes pour wok surgelés', en: 'Frozen stir-fry vegetables', code: 20273, kcal: 76, protein: 3.1, carbs: 5.8, fat: 3.9, price: 4 },
  ratatouilleVeg: { fr: 'Légumes pour ratatouille surgelés', en: 'Frozen ratatouille vegetables', code: 20266, kcal: 21, protein: 1, carbs: 3.2, fat: 0.1, price: 3 },
  tomato: { fr: 'Tomates', en: 'Tomatoes', code: 20047, kcal: 19.3, protein: 0.9, carbs: 2.5, fat: 0.3, price: 3, unit: 'piece', each: 120 },
  cherryTomato: { fr: 'Tomates cerises', en: 'Cherry tomatoes', code: 20172, kcal: 33.7, protein: 1.3, carbs: 5.6, fat: 0, price: 6 },
  tomatoPulp: { fr: 'Pulpe de tomate en boîte', en: 'Canned chopped tomatoes', code: 20169, kcal: 26.1, protein: 1.2, carbs: 3.6, fat: 0, price: 2 },
  onion: { fr: 'Oignons', en: 'Onions', code: 20034, kcal: 38, protein: 1.1, carbs: 6.2, fat: 0.6, price: 2, unit: 'piece', each: 100 },
  garlic: { fr: 'Ail', en: 'Garlic', code: 11000, kcal: 111, protein: 5.3, carbs: 18.6, fat: 0, price: 8, unit: 'clove', each: 3 },
  carrot: { fr: 'Carottes', en: 'Carrots', code: 20009, kcal: 40.2, protein: 0.6, carbs: 7.6, fat: 0, price: 1.5, unit: 'piece', each: 80 },
  zucchini: { fr: 'Courgettes', en: 'Courgettes', code: 20020, kcal: 16.5, protein: 1.2, carbs: 1.8, fat: 0.3, price: 2.5, unit: 'piece', each: 200 },
  pepper: { fr: 'Poivrons', en: 'Peppers', code: 20041, kcal: 27, protein: 0.8, carbs: 4.5, fat: 0.3, price: 4, unit: 'piece', each: 120 },
  mushroom: { fr: 'Champignons de Paris', en: 'Button mushrooms', code: 20056, kcal: 28, protein: 2.6, carbs: 3.1, fat: 0.4, price: 5 },
  leek: { fr: 'Poireaux', en: 'Leeks', code: 20039, kcal: 32.3, protein: 1.5, carbs: 4.9, fat: 0.2, price: 3, unit: 'piece', each: 90 },
  cucumber: { fr: 'Concombre', en: 'Cucumber', code: 20019, kcal: 15.6, protein: 0.6, carbs: 2.5, fat: 0.1, price: 2, unit: 'piece', each: 300 },
  salad: { fr: 'Salade verte', en: 'Lettuce', code: 20031, kcal: 15, protein: 1.3, carbs: 1.3, fat: 0.2, price: 8 },
  butternut: { fr: 'Courge butternut', en: 'Butternut squash', code: 20138, kcal: 30, protein: 1, carbs: 5.4, fat: 0.1, price: 2 },
  avocado: { fr: 'Avocats', en: 'Avocados', code: 13004, kcal: 205, protein: 1.6, carbs: 0.8, fat: 20.6, price: 6, unit: 'piece', each: 140 },
  lemon: { fr: 'Citrons', en: 'Lemons', code: 13009, kcal: 27.6, protein: 0, carbs: 1.6, fat: 0, price: 3, unit: 'piece', each: 60 },
  banana: { fr: 'Bananes', en: 'Bananas', code: 13005, kcal: 90.5, protein: 1.1, carbs: 19.7, fat: 0, price: 2, unit: 'piece', each: 120 },
  apple: { fr: 'Pommes', en: 'Apples', code: 13039, kcal: 52, protein: 0.2, carbs: 11.6, fat: 0.2, price: 2.5, unit: 'piece', each: 180 },
  pear: { fr: 'Poires', en: 'Pears', code: 13037, kcal: 54, protein: 0.5, carbs: 10.9, fat: 0.3, price: 3, unit: 'piece', each: 180 },
  orange: { fr: 'Oranges', en: 'Oranges', code: 13034, kcal: 45.5, protein: 0.8, carbs: 8, fat: 0, price: 2.5, unit: 'piece', each: 130 },
  kiwi: { fr: 'Kiwis', en: 'Kiwis', code: 13021, kcal: 60.5, protein: 0.9, carbs: 11, fat: 0.6, price: 4, unit: 'piece', each: 70 },
  berries: { fr: 'Fruits rouges surgelés', en: 'Frozen mixed berries', code: 13997, kcal: 49, protein: 1.1, carbs: 7.9, fat: 0.3, price: 8 },
  applesauce: { fr: 'Compote de pommes sans sucres ajoutés', en: 'Unsweetened apple sauce', code: 13187, kcal: 56.4, protein: 1.1, carbs: 11.7, fat: 0, price: 3 },
  dates: { fr: 'Dattes', en: 'Dates', code: 13011, kcal: 283, protein: 1.8, carbs: 64.7, fat: 0.2, price: 8, unit: 'piece', each: 8 },
  raisins: { fr: 'Raisins secs', en: 'Raisins', code: 13046, kcal: 321, protein: 3, carbs: 73.2, fat: 0.9, price: 6 },
  almonds: { fr: 'Amandes', en: 'Almonds', code: 15000, kcal: 600, protein: 18.8, carbs: 9.5, fat: 51.3, price: 13 },
  walnuts: { fr: 'Noix', en: 'Walnuts', code: 15005, kcal: 700, protein: 13.3, carbs: 6.9, fat: 67.3, price: 14 },
  peanutButter: { fr: 'Beurre de cacahuète', en: 'Peanut butter', code: 15202, kcal: 636, protein: 22.2, carbs: 16.1, fat: 52.5, price: 8, unit: 'spoon', each: 15 },
  chia: { fr: 'Graines de chia', en: 'Chia seeds', code: 15047, kcal: 442, protein: 16.5, carbs: 7.7, fat: 30.7, price: 10, unit: 'spoon', each: 10 },
  cocoa: { fr: 'Cacao non sucré', en: 'Unsweetened cocoa', code: 18100, kcal: 387, protein: 22.4, carbs: 11.6, fat: 20.6, price: 14, unit: 'spoon', each: 8 },
  darkChocolate: { fr: 'Chocolat noir 70 %', en: '70% dark chocolate', code: 31074, kcal: 591, protein: 10.4, carbs: 26.9, fat: 46.3, price: 13 },
  honey: { fr: 'Miel', en: 'Honey', code: 31008, kcal: 329, protein: 0.6, carbs: 81.7, fat: 0, price: 9, unit: 'spoon', each: 20 },
  soySauce: { fr: 'Sauce soja', en: 'Soy sauce', code: 11104, kcal: 45.5, protein: 7.1, carbs: 3.6, fat: 0.1, price: 7, unit: 'spoon', each: 15 },
  pesto: { fr: 'Pesto', en: 'Pesto', code: 11179, kcal: 370, protein: 3.9, carbs: 6.6, fat: 35.4, price: 10, unit: 'spoon', each: 15 },
  hummus: { fr: 'Houmous', en: 'Hummus', code: 25621, kcal: 288, protein: 8.2, carbs: 7.1, fat: 23.9, price: 8 },
});

export type IngredientKey = keyof typeof INGREDIENTS;
