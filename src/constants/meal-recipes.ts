/**
 * Catalogue de recettes simples, écrites pour djym (aucun texte repris d'un site ; photos : voir meal-photos.ts).
 * Quantités pour UNE part, poids avant cuisson. Les étapes ne donnent pas de poids : la part se règle dans l'app.
 *
 * Ne jamais renommer ni réutiliser un `id` : les plannings enregistrés sur les téléphones s'en servent.
 */
import type { IngredientKey } from '@/constants/meal-ingredients';

export type RecipeArt =
  | 'bowl' | 'eggs' | 'pancakes' | 'toast' | 'shake' | 'yogurt' | 'rice' | 'pasta' | 'wrap'
  | 'burger' | 'salad' | 'stew' | 'potato' | 'noodles' | 'fish' | 'gratin' | 'bites' | 'fruit';
/** `main` : déjeuner ou dîner */
export type RecipeMeal = 'breakfast' | 'main' | 'snack';
type Both<T> = [fr: T, en: T];

export type CatalogRecipe = {
  id: string;
  meal: RecipeMeal;
  art: RecipeArt;
  /** temps total, cuisson comprise (sans l'attente au frigo) */
  min: number;
  /** ni plaque, ni four, ni micro-ondes */
  raw?: true;
  /** se prépare à l'avance : se garde 3 jours au frigo */
  prep?: true;
  name: Both<string>;
  items: Partial<Record<IngredientKey, number>>;
  /** ce qui ne se pèse pas : épices, eau, vinaigre… Pas compté dans les calories */
  more?: Both<string>;
  steps: Both<string[]>;
};

const BREAKFAST: CatalogRecipe[] = [
  {
    id: 'overnight-oats-banana', meal: 'breakfast', art: 'bowl', min: 5, raw: true, prep: true,
    name: ['Overnight oats à la banane', 'Banana overnight oats'],
    items: { oats: 60, quark: 150, milk: 150, banana: 120 },
    more: ['cannelle', 'cinnamon'],
    steps: [
      ['Le soir, mélange les flocons, le fromage blanc et le lait dans un bocal.', 'Laisse au frigo toute la nuit.', 'Le matin, ajoute la banane en rondelles et la cannelle.'],
      ['In the evening, mix the oats, quark and milk in a jar.', 'Leave in the fridge overnight.', 'In the morning, top with sliced banana and cinnamon.'],
    ],
  },
  {
    id: 'overnight-oats-choco-peanut', meal: 'breakfast', art: 'bowl', min: 5, raw: true, prep: true,
    name: ['Overnight oats choco-cacahuète', 'Chocolate peanut overnight oats'],
    items: { oats: 60, quark: 100, milk: 200, cocoa: 8, peanutButter: 20, honey: 10 },
    steps: [
      ['Mélange tout dans un bocal, sauf le beurre de cacahuète.', 'Laisse au frigo toute la nuit.', 'Ajoute le beurre de cacahuète au moment de manger.'],
      ['Mix everything in a jar except the peanut butter.', 'Leave in the fridge overnight.', 'Add the peanut butter just before eating.'],
    ],
  },
  {
    id: 'porridge-apple', meal: 'breakfast', art: 'bowl', min: 8,
    name: ['Porridge pomme-cannelle', 'Apple cinnamon porridge'],
    items: { oats: 60, milk: 250, apple: 120, honey: 10 },
    more: ['cannelle', 'cinnamon'],
    steps: [
      ['Coupe la pomme en petits dés.', 'Fais chauffer le lait, les flocons et la pomme 5 minutes à feu doux en remuant.', 'Ajoute le miel et la cannelle.'],
      ['Dice the apple.', 'Simmer the milk, oats and apple for 5 minutes, stirring.', 'Finish with honey and cinnamon.'],
    ],
  },
  {
    id: 'porridge-choco-banana', meal: 'breakfast', art: 'bowl', min: 7,
    name: ['Porridge choco-banane', 'Chocolate banana porridge'],
    items: { oats: 60, milk: 250, banana: 120, cocoa: 8, peanutButter: 15 },
    steps: [
      ['Fais chauffer le lait, les flocons et le cacao 5 minutes en remuant.', 'Écrase la moitié de la banane dedans : elle remplace le sucre.', 'Ajoute le reste en rondelles et le beurre de cacahuète.'],
      ['Heat the milk, oats and cocoa for 5 minutes, stirring.', 'Mash in half the banana: it replaces the sugar.', 'Top with the rest, sliced, and the peanut butter.'],
    ],
  },
  {
    id: 'porridge-whey-berries', meal: 'breakfast', art: 'bowl', min: 6,
    name: ['Porridge whey et fruits rouges', 'Whey and berry porridge'],
    items: { oats: 60, milk: 250, whey: 30, berries: 100 },
    steps: [
      ['Fais chauffer le lait et les flocons 5 minutes en remuant.', 'Retire du feu, attends 1 minute, puis ajoute la whey : dans un plat brûlant, elle fait des grumeaux.', 'Ajoute les fruits rouges encore surgelés, ils fondent tout seuls.'],
      ['Heat the milk and oats for 5 minutes, stirring.', 'Take off the heat, wait 1 minute, then stir in the whey: it clumps when too hot.', 'Add the berries straight from the freezer, they melt on their own.'],
    ],
  },
  {
    id: 'scrambled-eggs-toast', meal: 'breakfast', art: 'eggs', min: 7,
    name: ['Œufs brouillés et tartines', 'Scrambled eggs on toast'],
    items: { egg: 165, wholeBread: 80, butter: 5, milk: 20 },
    more: ['sel, poivre', 'salt, pepper'],
    steps: [
      ['Bats les œufs avec le lait.', 'Fais fondre le beurre à feu doux, verse les œufs et remue sans arrêt 3 minutes.', 'Arrête quand c’est encore crémeux et sers avec le pain grillé.'],
      ['Beat the eggs with the milk.', 'Melt the butter over low heat, pour in the eggs and stir constantly for 3 minutes.', 'Stop while still creamy and serve with the toasted bread.'],
    ],
  },
  {
    id: 'ham-cheese-omelette', meal: 'breakfast', art: 'eggs', min: 8,
    name: ['Omelette jambon-fromage', 'Ham and cheese omelette'],
    items: { egg: 165, ham: 40, grated: 20, wholeBread: 40, oil: 5 },
    more: ['poivre', 'pepper'],
    steps: [
      ['Bats les œufs et coupe le jambon en morceaux.', 'Verse les œufs dans une poêle huilée et chaude.', 'Quand le dessous est pris, ajoute le jambon et le fromage, puis plie en deux.'],
      ['Beat the eggs and chop the ham.', 'Pour the eggs into a hot oiled pan.', 'Once the bottom is set, add the ham and cheese and fold in half.'],
    ],
  },
  {
    id: 'banana-oat-pancakes', meal: 'breakfast', art: 'pancakes', min: 15,
    name: ['Pancakes banane-avoine', 'Banana oat pancakes'],
    items: { oats: 60, egg: 110, banana: 120, milk: 50, oil: 5 },
    more: ['levure chimique, cannelle', 'baking powder, cinnamon'],
    steps: [
      ['Mixe les flocons, les œufs, la banane, le lait et une pincée de levure.', 'Verse des petits tas de pâte dans une poêle huilée, à feu moyen.', 'Retourne quand des bulles apparaissent, puis laisse 1 minute.'],
      ['Blend the oats, eggs, banana, milk and a pinch of baking powder.', 'Drop small rounds of batter into an oiled pan over medium heat.', 'Flip when bubbles appear, then cook 1 more minute.'],
    ],
  },
  {
    id: 'quark-pancakes', meal: 'breakfast', art: 'pancakes', min: 15,
    name: ['Pancakes au fromage blanc', 'Quark pancakes'],
    items: { quark: 150, egg: 110, flour: 50, oil: 5, honey: 15 },
    more: ['levure chimique', 'baking powder'],
    steps: [
      ['Fouette le fromage blanc et les œufs, puis ajoute la farine et une pincée de levure.', 'Fais cuire des petits pancakes 2 minutes de chaque côté.', 'Sers avec le miel.'],
      ['Whisk the quark and eggs, then add the flour and a pinch of baking powder.', 'Cook small pancakes for 2 minutes on each side.', 'Serve with the honey.'],
    ],
  },
  {
    id: 'two-ingredient-pancakes', meal: 'breakfast', art: 'pancakes', min: 10,
    name: ['Pancakes 2 ingrédients', '2-ingredient pancakes'],
    items: { egg: 110, banana: 120, oil: 5 },
    more: ['cannelle', 'cinnamon'],
    steps: [
      ['Écrase bien la banane, puis bats-la avec les œufs.', 'Fais des tout petits pancakes : ils se retournent plus facilement.', 'Compte 1 à 2 minutes de chaque côté, à feu doux.'],
      ['Mash the banana well, then beat it with the eggs.', 'Make tiny pancakes: they are easier to flip.', 'Cook 1 to 2 minutes per side over low heat.'],
    ],
  },
  {
    id: 'quark-muesli-bowl', meal: 'breakfast', art: 'yogurt', min: 3, raw: true,
    name: ['Bol fromage blanc, muesli, banane', 'Quark, muesli and banana bowl'],
    items: { quark: 250, muesli: 50, banana: 120 },
    steps: [
      ['Verse le fromage blanc dans un bol.', 'Ajoute le muesli et la banane en rondelles.'],
      ['Pour the quark into a bowl.', 'Top with muesli and sliced banana.'],
    ],
  },
  {
    id: 'quark-apple-walnut', meal: 'breakfast', art: 'yogurt', min: 4, raw: true,
    name: ['Bol fromage blanc, pomme et noix', 'Quark bowl with apple and walnuts'],
    items: { quark: 250, apple: 180, walnuts: 20, oats: 30, honey: 10 },
    more: ['cannelle', 'cinnamon'],
    steps: [
      ['Coupe la pomme en dés et casse les noix.', 'Mélange avec le fromage blanc et les flocons.', 'Termine par le miel et la cannelle.'],
      ['Dice the apple and break up the walnuts.', 'Mix with the quark and oats.', 'Finish with honey and cinnamon.'],
    ],
  },
  {
    id: 'muesli-milk', meal: 'breakfast', art: 'bowl', min: 2, raw: true,
    name: ['Muesli, lait et fruits rouges', 'Muesli with milk and berries'],
    items: { muesli: 70, milk: 250, berries: 80 },
    steps: [
      ['Sors les fruits rouges un peu avant, ou passe-les 30 secondes au micro-ondes.', 'Verse le lait sur le muesli et ajoute les fruits.'],
      ['Take the berries out a little ahead, or microwave them for 30 seconds.', 'Pour the milk over the muesli and add the berries.'],
    ],
  },
  {
    id: 'peanut-banana-toast', meal: 'breakfast', art: 'toast', min: 4,
    name: ['Tartines cacahuète-banane', 'Peanut butter banana toast'],
    items: { wholeBread: 80, peanutButter: 30, banana: 120, milk: 200 },
    steps: [
      ['Grille le pain et étale le beurre de cacahuète.', 'Ajoute la banane en rondelles.', 'Bois le lait à côté, il complète les protéines.'],
      ['Toast the bread and spread the peanut butter.', 'Top with sliced banana.', 'Have the milk on the side for extra protein.'],
    ],
  },
  {
    id: 'avocado-egg-toast', meal: 'breakfast', art: 'toast', min: 10,
    name: ['Tartines avocat et œufs', 'Avocado and egg toast'],
    items: { wholeBread: 80, avocado: 70, egg: 110, lemon: 10, oil: 5 },
    more: ['sel, poivre, piment', 'salt, pepper, chilli'],
    steps: [
      ['Écrase l’avocat avec un peu de jus de citron, du sel et du poivre.', 'Fais cuire les œufs au plat dans l’huile.', 'Étale l’avocat sur le pain grillé et pose les œufs dessus.'],
      ['Mash the avocado with a little lemon juice, salt and pepper.', 'Fry the eggs in the oil.', 'Spread the avocado on toasted bread and top with the eggs.'],
    ],
  },
  {
    id: 'smoked-salmon-toast', meal: 'breakfast', art: 'toast', min: 5, raw: true,
    name: ['Tartines saumon fumé et fromage frais', 'Smoked salmon and cream cheese toast'],
    items: { wholeBread: 80, creamCheese: 25, smokedSalmon: 60, cucumber: 60, lemon: 10 },
    more: ['aneth ou ciboulette', 'dill or chives'],
    steps: [
      ['Étale le fromage sur le pain.', 'Ajoute le concombre en fines tranches et le saumon.', 'Termine par un filet de citron.'],
      ['Spread the cheese on the bread.', 'Add thin cucumber slices and the salmon.', 'Finish with a squeeze of lemon.'],
    ],
  },
  {
    id: 'ricotta-pear-toast', meal: 'breakfast', art: 'toast', min: 5,
    name: ['Tartines ricotta, poire et miel', 'Ricotta, pear and honey toast'],
    items: { wholeBread: 80, ricotta: 100, pear: 90, honey: 10 },
    steps: [
      ['Grille le pain et étale la ricotta.', 'Ajoute la poire en lamelles et le miel.'],
      ['Toast the bread and spread the ricotta.', 'Top with sliced pear and honey.'],
    ],
  },
  {
    id: 'breakfast-burrito', meal: 'breakfast', art: 'wrap', min: 10,
    name: ['Burrito du matin', 'Breakfast burrito'],
    items: { tortilla: 62, egg: 110, kidneyBeans: 60, grated: 20, tomato: 60, oil: 5 },
    more: ['paprika ou piment', 'paprika or chilli'],
    steps: [
      ['Fais revenir les haricots et la tomate en dés 3 minutes dans l’huile.', 'Ajoute les œufs battus et remue jusqu’à ce qu’ils prennent.', 'Mets dans la tortilla avec le fromage et roule.'],
      ['Fry the beans and diced tomato in the oil for 3 minutes.', 'Add the beaten eggs and stir until set.', 'Fill the tortilla, add the cheese and roll.'],
    ],
  },
  {
    id: 'egg-muffin-sandwich', meal: 'breakfast', art: 'burger', min: 8,
    name: ['Muffin œuf, dinde, cheddar', 'Egg, turkey and cheddar muffin'],
    items: { englishMuffin: 65, egg: 55, turkeyHam: 60, cheddar: 20, oil: 5 },
    steps: [
      ['Ouvre et grille le muffin.', 'Fais cuire l’œuf à la poêle en cassant le jaune.', 'Empile le cheddar, la dinde et l’œuf, puis referme.'],
      ['Split and toast the muffin.', 'Fry the egg, breaking the yolk.', 'Stack the cheddar, turkey and egg, then close.'],
    ],
  },
  {
    id: 'protein-french-toast', meal: 'breakfast', art: 'toast', min: 12,
    name: ['Pain perdu aux fruits rouges', 'French toast with berries'],
    items: { bread: 105, egg: 110, milk: 100, butter: 5, berries: 80, honey: 10 },
    more: ['cannelle ou vanille', 'cinnamon or vanilla'],
    steps: [
      ['Bats les œufs avec le lait et la cannelle.', 'Trempe les tranches de pain 20 secondes de chaque côté.', 'Fais dorer 3 minutes par face dans le beurre, puis ajoute les fruits et le miel.'],
      ['Beat the eggs with the milk and cinnamon.', 'Soak the bread slices for 20 seconds per side.', 'Brown in the butter for 3 minutes per side, then add the berries and honey.'],
    ],
  },
  {
    id: 'baked-oats-apple', meal: 'breakfast', art: 'gratin', min: 35, prep: true,
    name: ['Avoine au four à la pomme', 'Apple baked oats'],
    items: { oats: 60, egg: 55, milk: 120, apple: 100, raisins: 15 },
    more: ['levure chimique, cannelle', 'baking powder, cinnamon'],
    steps: [
      ['Préchauffe le four à 180 °C.', 'Mélange tout avec la pomme râpée ou en dés, et une pincée de levure.', 'Fais cuire 25 à 30 minutes dans un petit plat.'],
      ['Preheat the oven to 180 °C.', 'Mix everything with the grated or diced apple and a pinch of baking powder.', 'Bake for 25 to 30 minutes in a small dish.'],
    ],
  },
  {
    id: 'chia-pudding', meal: 'breakfast', art: 'yogurt', min: 5, raw: true, prep: true,
    name: ['Pudding de chia aux fruits rouges', 'Berry chia pudding'],
    items: { chia: 30, milk: 200, quark: 100, berries: 100, honey: 10 },
    steps: [
      ['Mélange les graines de chia, le lait et le miel. Remue encore 5 minutes plus tard pour éviter les paquets.', 'Laisse au frigo toute la nuit.', 'Ajoute le fromage blanc et les fruits rouges.'],
      ['Mix the chia seeds, milk and honey. Stir again 5 minutes later to avoid lumps.', 'Leave in the fridge overnight.', 'Top with the quark and berries.'],
    ],
  },
  {
    id: 'smoothie-bowl', meal: 'breakfast', art: 'yogurt', min: 5, raw: true,
    name: ['Smoothie bowl fruits rouges', 'Berry smoothie bowl'],
    items: { quark: 200, banana: 120, berries: 100, muesli: 30 },
    steps: [
      ['Mixe le fromage blanc, la banane et les fruits encore surgelés.', 'Verse dans un bol et ajoute le muesli.'],
      ['Blend the quark, banana and still-frozen berries.', 'Pour into a bowl and top with the muesli.'],
    ],
  },
  {
    id: 'breakfast-shake', meal: 'breakfast', art: 'shake', min: 4, raw: true,
    name: ['Petit-déj à boire avoine-banane', 'Drinkable oat banana breakfast'],
    items: { oats: 50, milk: 300, banana: 120, peanutButter: 20 },
    steps: [
      ['Mixe d’abord les flocons seuls pour en faire une poudre.', 'Ajoute le reste et mixe 30 secondes.'],
      ['Blend the oats alone first to turn them into powder.', 'Add everything else and blend for 30 seconds.'],
    ],
  },
  {
    id: 'egg-cups', meal: 'breakfast', art: 'eggs', min: 25, prep: true,
    name: ['Petits flans aux œufs et jambon', 'Ham and egg cups'],
    items: { egg: 165, ham: 40, spinach: 60, grated: 15, bread: 35 },
    more: ['sel, poivre', 'salt, pepper'],
    steps: [
      ['Préchauffe le four à 180 °C. Décongèle les épinards et presse-les.', 'Bats les œufs, ajoute le jambon en dés, les épinards et le fromage.', 'Verse dans des moules à muffins et fais cuire 18 minutes. À manger avec le pain.'],
      ['Preheat the oven to 180 °C. Thaw the spinach and squeeze it dry.', 'Beat the eggs, add the diced ham, spinach and cheese.', 'Pour into muffin tins and bake for 18 minutes. Eat with the bread.'],
    ],
  },
  {
    id: 'shakshuka', meal: 'breakfast', art: 'eggs', min: 18,
    name: ['Shakshuka express', 'Quick shakshuka'],
    items: { egg: 165, tomatoPulp: 200, onion: 50, pepper: 60, oil: 5, wholeBread: 40 },
    more: ['cumin, paprika, sel', 'cumin, paprika, salt'],
    steps: [
      ['Fais revenir l’oignon et le poivron 5 minutes dans l’huile avec les épices.', 'Ajoute la tomate et laisse épaissir 5 minutes.', 'Casse les œufs dans la sauce, couvre et laisse cuire 5 minutes. Sers avec le pain.'],
      ['Fry the onion and pepper in the oil with the spices for 5 minutes.', 'Add the tomatoes and simmer for 5 minutes.', 'Crack the eggs into the sauce, cover and cook for 5 minutes. Serve with the bread.'],
    ],
  },
  {
    id: 'tofu-scramble', meal: 'breakfast', art: 'eggs', min: 10,
    name: ['Tofu brouillé à la tomate', 'Tomato tofu scramble'],
    items: { tofu: 150, tomato: 120, onion: 40, oil: 5, wholeBread: 60 },
    more: ['curcuma ou curry, sel', 'turmeric or curry powder, salt'],
    steps: [
      ['Émiette le tofu à la fourchette.', 'Fais revenir l’oignon, puis le tofu et les épices 5 minutes.', 'Ajoute la tomate en dés 2 minutes et sers avec le pain.'],
      ['Crumble the tofu with a fork.', 'Fry the onion, then the tofu and spices for 5 minutes.', 'Add the diced tomato for 2 minutes and serve with the bread.'],
    ],
  },
  {
    id: 'semolina-milk', meal: 'breakfast', art: 'bowl', min: 10, prep: true,
    name: ['Semoule au lait et raisins', 'Milk semolina with raisins'],
    items: { semolina: 50, milk: 350, raisins: 20, honey: 10 },
    more: ['vanille', 'vanilla'],
    steps: [
      ['Fais chauffer le lait avec la vanille.', 'Verse la semoule en pluie et remue 5 minutes à feu doux.', 'Ajoute les raisins et le miel. C’est bon chaud ou froid.'],
      ['Heat the milk with the vanilla.', 'Sprinkle in the semolina and stir for 5 minutes over low heat.', 'Add the raisins and honey. Good hot or cold.'],
    ],
  },
  {
    id: 'rice-pudding', meal: 'breakfast', art: 'bowl', min: 35, prep: true,
    name: ['Riz au lait protéiné', 'High-protein rice pudding'],
    items: { rice: 50, milk: 350, quark: 150, honey: 15 },
    more: ['vanille, cannelle', 'vanilla, cinnamon'],
    steps: [
      ['Fais cuire le riz dans le lait avec la vanille, 25 à 30 minutes à feu très doux, en remuant souvent.', 'Laisse tiédir.', 'Ajoute le fromage blanc et le miel.'],
      ['Cook the rice in the milk with the vanilla for 25 to 30 minutes over very low heat, stirring often.', 'Let it cool a little.', 'Stir in the quark and honey.'],
    ],
  },
];

const MAINS: CatalogRecipe[] = [
  // Poulet et dinde
  {
    id: 'chicken-rice-broccoli', meal: 'main', art: 'rice', min: 20, prep: true,
    name: ['Poulet, riz, brocoli', 'Chicken, rice and broccoli'],
    items: { chicken: 150, rice: 80, broccoli: 200, oil: 10, soySauce: 10 },
    more: ['ail en poudre, paprika', 'garlic powder, paprika'],
    steps: [
      ['Fais cuire le riz. Ajoute le brocoli dans la casserole les 6 dernières minutes.', 'Coupe le poulet en morceaux et fais-le dorer 8 minutes dans l’huile avec les épices.', 'Mélange tout avec la sauce soja.'],
      ['Cook the rice. Add the broccoli to the pan for the last 6 minutes.', 'Cut the chicken into pieces and brown in the oil with the spices for 8 minutes.', 'Mix everything with the soy sauce.'],
    ],
  },
  {
    id: 'chicken-coconut-curry', meal: 'main', art: 'rice', min: 20, prep: true,
    name: ['Curry de poulet au lait de coco', 'Coconut chicken curry'],
    items: { chicken: 150, coconutMilk: 80, rice: 70, onion: 50, oil: 5 },
    more: ['curry, sel', 'curry powder, salt'],
    steps: [
      ['Fais cuire le riz.', 'Fais revenir l’oignon et le poulet en dés 6 minutes avec une cuillère de curry.', 'Ajoute le lait de coco et laisse mijoter 8 minutes.'],
      ['Cook the rice.', 'Fry the onion and diced chicken with a spoon of curry powder for 6 minutes.', 'Add the coconut milk and simmer for 8 minutes.'],
    ],
  },
  {
    id: 'chicken-pesto-pasta', meal: 'main', art: 'pasta', min: 15,
    name: ['Pâtes au poulet et pesto', 'Chicken pesto pasta'],
    items: { pasta: 90, chicken: 130, pesto: 25, cherryTomato: 100, oil: 5 },
    steps: [
      ['Fais cuire les pâtes et garde un peu d’eau de cuisson.', 'Fais dorer le poulet en lanières 8 minutes dans l’huile.', 'Mélange avec le pesto, un peu d’eau des pâtes et les tomates coupées en deux.'],
      ['Cook the pasta and save a little of the water.', 'Brown the sliced chicken in the oil for 8 minutes.', 'Toss with the pesto, a splash of pasta water and the halved tomatoes.'],
    ],
  },
  {
    id: 'chicken-wraps', meal: 'main', art: 'wrap', min: 12,
    name: ['Wraps poulet-crudités', 'Chicken salad wraps'],
    items: { tortilla: 124, chicken: 120, salad: 40, tomato: 80, yogurt: 50, oil: 5 },
    more: ['moutarde, sel, poivre', 'mustard, salt, pepper'],
    steps: [
      ['Fais cuire le poulet en lanières 8 minutes dans l’huile.', 'Mélange le yaourt avec un peu de moutarde pour faire la sauce.', 'Garnis les tortillas et roule bien serré.'],
      ['Cook the sliced chicken in the oil for 8 minutes.', 'Mix the yogurt with a little mustard to make a sauce.', 'Fill the tortillas and roll tightly.'],
    ],
  },
  {
    id: 'chicken-burrito-bowl', meal: 'main', art: 'rice', min: 20, prep: true,
    name: ['Burrito bowl au poulet', 'Chicken burrito bowl'],
    items: { rice: 70, chicken: 130, kidneyBeans: 80, corn: 50, tomato: 100, avocado: 50, oil: 5 },
    more: ['paprika, cumin, citron', 'paprika, cumin, lemon'],
    steps: [
      ['Fais cuire le riz.', 'Fais dorer le poulet en dés avec les épices, puis ajoute les haricots et le maïs 2 minutes.', 'Sers sur le riz avec la tomate et l’avocat. Si tu prépares à l’avance, ajoute l’avocat au dernier moment.'],
      ['Cook the rice.', 'Brown the diced chicken with the spices, then add the beans and corn for 2 minutes.', 'Serve over the rice with tomato and avocado. If cooking ahead, add the avocado at the last minute.'],
    ],
  },
  {
    id: 'chicken-fajitas', meal: 'main', art: 'wrap', min: 18,
    name: ['Fajitas de poulet', 'Chicken fajitas'],
    items: { tortilla: 124, chicken: 130, pepper: 120, onion: 60, oil: 8, yogurt: 40 },
    more: ['paprika, cumin, piment', 'paprika, cumin, chilli'],
    steps: [
      ['Coupe le poulet, le poivron et l’oignon en lanières.', 'Fais tout sauter à feu vif 10 minutes avec les épices.', 'Garnis les tortillas chaudes et ajoute le yaourt.'],
      ['Slice the chicken, pepper and onion.', 'Stir-fry everything over high heat with the spices for 10 minutes.', 'Fill the warm tortillas and add the yogurt.'],
    ],
  },
  {
    id: 'chicken-sweet-potato-tray', meal: 'main', art: 'gratin', min: 40, prep: true,
    name: ['Plaque poulet, patate douce, brocoli', 'Chicken, sweet potato and broccoli tray bake'],
    items: { chicken: 150, sweetPotato: 250, broccoli: 150, oil: 10 },
    more: ['paprika, ail en poudre, sel', 'paprika, garlic powder, salt'],
    steps: [
      ['Préchauffe le four à 200 °C. Coupe la patate douce en petits dés.', 'Mélange-la avec la moitié de l’huile et les épices, puis enfourne 15 minutes.', 'Ajoute le poulet et le brocoli avec le reste d’huile, et remets 20 minutes.'],
      ['Preheat the oven to 200 °C. Cut the sweet potato into small cubes.', 'Toss with half the oil and the spices, then bake for 15 minutes.', 'Add the chicken, broccoli and remaining oil and bake for 20 more minutes.'],
    ],
  },
  {
    id: 'chicken-noodles', meal: 'main', art: 'noodles', min: 15,
    name: ['Nouilles sautées au poulet', 'Chicken stir-fried noodles'],
    items: { noodles: 80, chicken: 130, wokVeg: 200, soySauce: 15, oil: 5 },
    more: ['ail, gingembre', 'garlic, ginger'],
    steps: [
      ['Fais cuire les nouilles et égoutte-les.', 'Fais sauter le poulet en lanières 5 minutes à feu vif, puis les légumes 5 minutes.', 'Ajoute les nouilles et la sauce soja, mélange 1 minute.'],
      ['Cook the noodles and drain.', 'Stir-fry the sliced chicken for 5 minutes over high heat, then the vegetables for 5 minutes.', 'Add the noodles and soy sauce and toss for 1 minute.'],
    ],
  },
  {
    id: 'light-caesar', meal: 'main', art: 'salad', min: 15,
    name: ['Salade César légère', 'Light Caesar salad'],
    items: { chicken: 140, salad: 100, bread: 35, parmesan: 15, yogurt: 60, oil: 5 },
    more: ['moutarde, citron, poivre', 'mustard, lemon, pepper'],
    steps: [
      ['Fais dorer le poulet 10 minutes dans l’huile et le pain en dés à côté.', 'Mélange le yaourt, un peu de moutarde, du citron et la moitié du parmesan.', 'Assemble la salade, le poulet, le pain et la sauce, puis le reste du parmesan.'],
      ['Brown the chicken in the oil for 10 minutes, with the diced bread alongside.', 'Mix the yogurt, a little mustard, lemon and half the parmesan.', 'Combine the lettuce, chicken, bread and dressing, then add the rest of the parmesan.'],
    ],
  },
  {
    id: 'yogurt-chicken', meal: 'main', art: 'rice', min: 25, prep: true,
    name: ['Poulet tandoori au yaourt', 'Tandoori yogurt chicken'],
    items: { chicken: 160, yogurt: 125, rice: 70, cucumber: 120 },
    more: ['mélange tandoori ou paprika-cumin, citron', 'tandoori mix or paprika and cumin, lemon'],
    steps: [
      ['Mélange le poulet en morceaux avec la moitié du yaourt et les épices. S’il y a le temps, laisse 1 heure au frigo.', 'Fais cuire au four 18 minutes à 210 °C, ou à la poêle 10 minutes.', 'Sers avec le riz, le concombre et le reste du yaourt.'],
      ['Mix the chicken pieces with half the yogurt and the spices. If you have time, chill for 1 hour.', 'Bake for 18 minutes at 210 °C, or pan-fry for 10 minutes.', 'Serve with the rice, cucumber and remaining yogurt.'],
    ],
  },
  {
    id: 'chicken-couscous', meal: 'main', art: 'stew', min: 30, prep: true,
    name: ['Couscous express au poulet', 'Quick chicken couscous'],
    items: { couscous: 70, chicken: 130, chickpeas: 80, carrot: 80, zucchini: 100, tomatoPulp: 100, oil: 5 },
    more: ['ras el-hanout, sel', 'ras el hanout, salt'],
    steps: [
      ['Fais dorer le poulet en morceaux dans l’huile avec les épices.', 'Ajoute les carottes, la courgette, la tomate et un verre d’eau. Laisse mijoter 20 minutes.', 'Ajoute les pois chiches à la fin et sers sur la graine gonflée à l’eau chaude.'],
      ['Brown the chicken pieces in the oil with the spices.', 'Add the carrots, courgette, tomatoes and a glass of water. Simmer for 20 minutes.', 'Add the chickpeas at the end and serve over couscous soaked in hot water.'],
    ],
  },
  {
    id: 'mustard-mushroom-chicken', meal: 'main', art: 'rice', min: 20, prep: true,
    name: ['Poulet moutarde-champignons', 'Mustard mushroom chicken'],
    items: { chicken: 150, mushroom: 150, cream: 50, rice: 70, oil: 5 },
    more: ['moutarde, sel, poivre', 'mustard, salt, pepper'],
    steps: [
      ['Fais cuire le riz.', 'Fais dorer le poulet, puis ajoute les champignons en lamelles 6 minutes.', 'Ajoute la crème et une cuillère de moutarde, et laisse 3 minutes à feu doux.'],
      ['Cook the rice.', 'Brown the chicken, then add the sliced mushrooms for 6 minutes.', 'Add the cream and a spoon of mustard and leave on low heat for 3 minutes.'],
    ],
  },
  {
    id: 'lemon-chicken-potatoes', meal: 'main', art: 'potato', min: 45, prep: true,
    name: ['Poulet citron et pommes de terre au four', 'Baked lemon chicken and potatoes'],
    items: { chicken: 150, potato: 300, onion: 60, lemon: 30, oil: 10 },
    more: ['thym ou herbes, sel', 'thyme or herbs, salt'],
    steps: [
      ['Préchauffe le four à 200 °C. Coupe les pommes de terre en petits quartiers.', 'Mélange-les avec l’huile, l’oignon et les herbes, puis enfourne 20 minutes.', 'Ajoute le poulet et le citron, et remets 20 minutes.'],
      ['Preheat the oven to 200 °C. Cut the potatoes into small wedges.', 'Toss with the oil, onion and herbs, then bake for 20 minutes.', 'Add the chicken and lemon and bake for 20 more minutes.'],
    ],
  },
  {
    id: 'one-pot-chicken-pasta', meal: 'main', art: 'pasta', min: 20, prep: true,
    name: ['One pot pâtes, poulet, tomate', 'One-pot tomato chicken pasta'],
    items: { pasta: 90, chicken: 120, tomatoPulp: 200, onion: 50, grated: 15, oil: 5 },
    more: ['origan, ail en poudre, sel', 'oregano, garlic powder, salt'],
    steps: [
      ['Fais dorer le poulet et l’oignon 5 minutes dans une grande casserole.', 'Ajoute les pâtes crues, la tomate, les épices et de l’eau juste à hauteur.', 'Laisse cuire 10 à 12 minutes en remuant. Ajoute le fromage.'],
      ['Brown the chicken and onion for 5 minutes in a large pan.', 'Add the uncooked pasta, tomatoes, spices and water just to cover.', 'Cook for 10 to 12 minutes, stirring. Add the cheese.'],
    ],
  },
  {
    id: 'chicken-spinach-gnocchi', meal: 'main', art: 'pasta', min: 15,
    name: ['Gnocchis poulet-épinards', 'Chicken and spinach gnocchi'],
    items: { gnocchi: 200, chicken: 120, spinach: 150, cream: 40, oil: 5 },
    more: ['ail, muscade, poivre', 'garlic, nutmeg, pepper'],
    steps: [
      ['Fais dorer le poulet en dés 6 minutes, puis mets-le de côté.', 'Dans la même poêle, fais dorer les gnocchis 4 minutes.', 'Ajoute les épinards, la crème et le poulet, et laisse 5 minutes.'],
      ['Brown the diced chicken for 6 minutes, then set aside.', 'In the same pan, brown the gnocchi for 4 minutes.', 'Add the spinach, cream and chicken and cook for 5 minutes.'],
    ],
  },
  {
    id: 'tortilla-pizza', meal: 'main', art: 'bites', min: 15,
    name: ['Pizza sur tortilla au poulet', 'Chicken tortilla pizza'],
    items: { tortilla: 124, tomatoPulp: 80, chicken: 100, mozzarella: 60, pepper: 40 },
    more: ['origan, sel', 'oregano, salt'],
    steps: [
      ['Préchauffe le four à 210 °C. Coupe le poulet en petits dés et fais-le cuire 6 minutes à la poêle.', 'Étale la tomate sur les tortillas, puis ajoute le poulet, le poivron et la mozzarella.', 'Enfourne 7 minutes, jusqu’à ce que les bords soient dorés.'],
      ['Preheat the oven to 210 °C. Dice the chicken and pan-fry for 6 minutes.', 'Spread the tomatoes on the tortillas, then add the chicken, pepper and mozzarella.', 'Bake for 7 minutes until the edges are golden.'],
    ],
  },
  {
    id: 'turkey-green-beans', meal: 'main', art: 'fish', min: 15,
    name: ['Escalope de dinde, haricots verts, riz', 'Turkey escalope, green beans and rice'],
    items: { turkey: 150, greenBeans: 200, rice: 60, oil: 8, lemon: 15 },
    more: ['ail, persil, sel', 'garlic, parsley, salt'],
    steps: [
      ['Fais cuire le riz et les haricots verts.', 'Fais dorer l’escalope 4 minutes de chaque côté dans l’huile.', 'Ajoute l’ail et le citron en fin de cuisson.'],
      ['Cook the rice and green beans.', 'Brown the escalope in the oil for 4 minutes per side.', 'Add the garlic and lemon at the end.'],
    ],
  },
  {
    id: 'paprika-turkey-bulgur', meal: 'main', art: 'stew', min: 22, prep: true,
    name: ['Dinde au paprika et boulgour', 'Paprika turkey with bulgur'],
    items: { turkey: 140, bulgur: 70, pepper: 120, tomatoPulp: 120, onion: 40, oil: 5 },
    more: ['paprika, sel', 'paprika, salt'],
    steps: [
      ['Fais revenir l’oignon, le poivron et la dinde en lanières 6 minutes.', 'Ajoute la tomate, une bonne cuillère de paprika et un demi-verre d’eau. Laisse 10 minutes.', 'Sers avec le boulgour cuit 10 minutes à l’eau.'],
      ['Fry the onion, pepper and sliced turkey for 6 minutes.', 'Add the tomatoes, a good spoon of paprika and half a glass of water. Simmer for 10 minutes.', 'Serve with the bulgur, boiled for 10 minutes.'],
    ],
  },
  {
    id: 'oat-crusted-turkey', meal: 'main', art: 'potato', min: 30,
    name: ['Escalope panée aux flocons d’avoine', 'Oat-crusted turkey escalope'],
    items: { turkey: 150, egg: 55, oats: 30, oil: 10, potato: 250 },
    more: ['paprika, sel', 'paprika, salt'],
    steps: [
      ['Fais cuire les pommes de terre 20 minutes à l’eau.', 'Trempe l’escalope dans l’œuf battu, puis dans les flocons mixés avec le paprika.', 'Fais dorer 4 à 5 minutes de chaque côté dans l’huile.'],
      ['Boil the potatoes for 20 minutes.', 'Dip the escalope in beaten egg, then in oats blended with the paprika.', 'Fry in the oil for 4 to 5 minutes per side.'],
    ],
  },
  {
    id: 'fit-carbonara', meal: 'main', art: 'pasta', min: 15,
    name: ['Carbonara légère à la dinde', 'Light turkey carbonara'],
    items: { pasta: 90, turkeyHam: 90, quark: 100, parmesan: 20, onion: 40, oil: 5 },
    more: ['poivre', 'pepper'],
    steps: [
      ['Fais cuire les pâtes et garde un peu d’eau de cuisson.', 'Fais revenir l’oignon et la dinde en lanières 5 minutes.', 'Hors du feu, mélange avec les pâtes, le fromage blanc, un peu d’eau et le parmesan.'],
      ['Cook the pasta and save a little of the water.', 'Fry the onion and sliced turkey for 5 minutes.', 'Off the heat, mix with the pasta, quark, a splash of water and the parmesan.'],
    ],
  },
  // Bœuf
  {
    id: 'bolognese', meal: 'main', art: 'pasta', min: 30, prep: true,
    name: ['Pâtes bolognaise', 'Pasta bolognese'],
    items: { pasta: 90, beef: 125, tomatoPulp: 200, onion: 50, carrot: 50, oil: 5 },
    more: ['origan, ail, sel', 'oregano, garlic, salt'],
    steps: [
      ['Fais revenir l’oignon et la carotte en petits dés 5 minutes.', 'Ajoute la viande et émiette-la, puis la tomate. Laisse mijoter 15 minutes.', 'Sers sur les pâtes. La sauce se congèle très bien.'],
      ['Fry the finely diced onion and carrot for 5 minutes.', 'Add the mince and break it up, then the tomatoes. Simmer for 15 minutes.', 'Serve over the pasta. The sauce freezes very well.'],
    ],
  },
  {
    id: 'chili-con-carne', meal: 'main', art: 'stew', min: 30, prep: true,
    name: ['Chili con carne', 'Chili con carne'],
    items: { beef: 125, kidneyBeans: 120, tomatoPulp: 200, onion: 50, rice: 60, oil: 5 },
    more: ['cumin, paprika, piment', 'cumin, paprika, chilli'],
    steps: [
      ['Fais dorer l’oignon et la viande avec les épices.', 'Ajoute la tomate et les haricots, et laisse mijoter 20 minutes.', 'Sers avec le riz.'],
      ['Brown the onion and mince with the spices.', 'Add the tomatoes and beans and simmer for 20 minutes.', 'Serve with the rice.'],
    ],
  },
  {
    id: 'steak-mash', meal: 'main', art: 'potato', min: 30,
    name: ['Steak haché, purée maison, haricots verts', 'Minced steak, mash and green beans'],
    items: { beef: 125, potato: 300, milk: 60, butter: 5, greenBeans: 150 },
    more: ['sel, muscade', 'salt, nutmeg'],
    steps: [
      ['Fais cuire les pommes de terre en morceaux 15 à 20 minutes à l’eau.', 'Écrase-les avec le lait chaud et le beurre.', 'Fais cuire les haricots, puis le steak à la poêle jusqu’à ce qu’il soit bien cuit au centre.'],
      ['Boil the potato chunks for 15 to 20 minutes.', 'Mash with the warm milk and butter.', 'Cook the beans, then pan-fry the steak until cooked through.'],
    ],
  },
  {
    id: 'homemade-burger', meal: 'main', art: 'burger', min: 15,
    name: ['Burger maison', 'Homemade burger'],
    items: { bun: 80, beef: 125, cheddar: 20, tomato: 60, salad: 20, onion: 20 },
    more: ['moutarde, cornichons', 'mustard, gherkins'],
    steps: [
      ['Forme un steak plat et fais-le cuire 3 à 4 minutes de chaque côté.', 'Pose le cheddar dessus la dernière minute.', 'Grille le pain et monte le burger.'],
      ['Shape a flat patty and cook for 3 to 4 minutes per side.', 'Put the cheddar on top for the last minute.', 'Toast the bun and build the burger.'],
    ],
  },
  {
    id: 'shepherds-pie', meal: 'main', art: 'gratin', min: 45, prep: true,
    name: ['Hachis parmentier', 'Cottage pie'],
    items: { potato: 300, beef: 125, onion: 60, milk: 60, grated: 20, tomatoPulp: 50, oil: 5 },
    more: ['sel, poivre, muscade', 'salt, pepper, nutmeg'],
    steps: [
      ['Fais cuire les pommes de terre et écrase-les avec le lait.', 'Fais dorer l’oignon et la viande, puis ajoute la tomate.', 'Étale la viande, la purée et le fromage dans un plat, et enfourne 15 minutes à 200 °C.'],
      ['Boil the potatoes and mash with the milk.', 'Brown the onion and mince, then add the tomatoes.', 'Layer the meat, mash and cheese in a dish and bake for 15 minutes at 200 °C.'],
    ],
  },
  {
    id: 'korean-beef-bowl', meal: 'main', art: 'rice', min: 15, prep: true,
    name: ['Bol de bœuf façon coréenne', 'Korean-style beef bowl'],
    items: { beef: 125, rice: 75, carrot: 80, cucumber: 80, soySauce: 15, honey: 8, oil: 5 },
    more: ['ail, gingembre, piment', 'garlic, ginger, chilli'],
    steps: [
      ['Fais cuire le riz.', 'Fais dorer la viande à feu vif, puis ajoute la sauce soja, le miel, l’ail et le gingembre. Laisse 2 minutes.', 'Sers sur le riz avec la carotte râpée et le concombre.'],
      ['Cook the rice.', 'Brown the mince over high heat, then add the soy sauce, honey, garlic and ginger. Leave for 2 minutes.', 'Serve over the rice with grated carrot and cucumber.'],
    ],
  },
  {
    id: 'beef-tacos', meal: 'main', art: 'wrap', min: 15,
    name: ['Tacos au bœuf', 'Beef tacos'],
    items: { tortilla: 124, beef: 125, corn: 50, tomato: 80, grated: 20, salad: 20 },
    more: ['paprika, cumin, piment', 'paprika, cumin, chilli'],
    steps: [
      ['Fais dorer la viande avec les épices 6 minutes, puis ajoute le maïs.', 'Réchauffe les tortillas 20 secondes de chaque côté dans une poêle sèche.', 'Garnis avec la viande, la tomate, la salade et le fromage.'],
      ['Brown the mince with the spices for 6 minutes, then add the corn.', 'Warm the tortillas for 20 seconds per side in a dry pan.', 'Fill with the meat, tomato, lettuce and cheese.'],
    ],
  },
  {
    id: 'beef-zucchini-rice', meal: 'main', art: 'rice', min: 25, prep: true,
    name: ['Poêlée bœuf, courgette, riz', 'Beef, courgette and rice skillet'],
    items: { beef: 125, zucchini: 200, rice: 70, tomatoPulp: 100, onion: 40, oil: 5 },
    more: ['herbes de Provence, sel', 'mixed herbs, salt'],
    steps: [
      ['Fais dorer l’oignon et la viande.', 'Ajoute les courgettes en dés et la tomate, et laisse cuire 12 minutes.', 'Mélange avec le riz cuit.'],
      ['Brown the onion and mince.', 'Add the diced courgette and tomatoes and cook for 12 minutes.', 'Mix with the cooked rice.'],
    ],
  },
  {
    id: 'meatballs-couscous', meal: 'main', art: 'stew', min: 30, prep: true,
    name: ['Boulettes de bœuf sauce tomate et semoule', 'Beef meatballs in tomato sauce with couscous'],
    items: { beef: 125, oats: 15, tomatoPulp: 200, onion: 40, couscous: 70, oil: 5 },
    more: ['cumin, persil, sel', 'cumin, parsley, salt'],
    steps: [
      ['Mélange la viande, les flocons et les épices, puis forme des boulettes.', 'Fais-les dorer 5 minutes dans l’huile avec l’oignon.', 'Ajoute la tomate, couvre et laisse 15 minutes. Sers avec la graine de couscous.'],
      ['Mix the mince, oats and spices and shape into balls.', 'Brown them in the oil with the onion for 5 minutes.', 'Add the tomatoes, cover and simmer for 15 minutes. Serve with the couscous.'],
    ],
  },
  {
    id: 'beef-broccoli', meal: 'main', art: 'rice', min: 18,
    name: ['Bœuf sauté au brocoli', 'Beef and broccoli stir-fry'],
    items: { steak: 130, broccoli: 200, rice: 75, soySauce: 20, oil: 8, honey: 5 },
    more: ['ail, gingembre', 'garlic, ginger'],
    steps: [
      ['Fais cuire le riz et le brocoli.', 'Coupe la viande en fines lanières et saisis-la 2 minutes à feu très vif.', 'Ajoute le brocoli, la sauce soja, le miel et l’ail, et mélange 1 minute.'],
      ['Cook the rice and broccoli.', 'Slice the beef thinly and sear for 2 minutes over very high heat.', 'Add the broccoli, soy sauce, honey and garlic and toss for 1 minute.'],
    ],
  },
  {
    id: 'beef-carrots', meal: 'main', art: 'stew', min: 150, prep: true,
    name: ['Bœuf-carottes', 'Beef and carrot stew'],
    items: { stewBeef: 150, carrot: 200, potato: 200, onion: 80, oil: 8 },
    more: ['bouillon cube, thym, laurier', 'stock cube, thyme, bay leaf'],
    steps: [
      ['Fais dorer la viande en morceaux puis l’oignon dans une cocotte.', 'Couvre d’eau, ajoute le bouillon et les herbes, et laisse mijoter 1 h 30.', 'Ajoute les carottes et les pommes de terre, puis laisse encore 40 minutes. Rien à surveiller.'],
      ['Brown the beef pieces, then the onion, in a casserole.', 'Cover with water, add the stock and herbs and simmer for 1 h 30.', 'Add the carrots and potatoes and cook for 40 more minutes. No need to watch it.'],
    ],
  },
  // Porc
  {
    id: 'ham-peas-pasta', meal: 'main', art: 'pasta', min: 12,
    name: ['Coquillettes jambon, petits pois, fromage', 'Ham, pea and cheese pasta'],
    items: { pasta: 90, ham: 80, peas: 100, grated: 25 },
    more: ['poivre', 'pepper'],
    steps: [
      ['Fais cuire les pâtes avec les petits pois dans la même eau.', 'Égoutte, puis ajoute le jambon en dés et le fromage.', 'Mélange hors du feu jusqu’à ce que ça file.'],
      ['Cook the pasta and peas in the same water.', 'Drain, then add the diced ham and cheese.', 'Stir off the heat until melted.'],
    ],
  },
  {
    id: 'pork-mustard-potatoes', meal: 'main', art: 'potato', min: 30,
    name: ['Filet mignon à la moutarde', 'Mustard pork tenderloin'],
    items: { porkFillet: 150, potato: 300, cream: 40, greenBeans: 150, oil: 5 },
    more: ['moutarde, sel, poivre', 'mustard, salt, pepper'],
    steps: [
      ['Fais cuire les pommes de terre à la vapeur ou à l’eau, avec les haricots les 8 dernières minutes.', 'Coupe le porc en tranches et fais-le dorer 4 minutes de chaque côté.', 'Ajoute la crème et la moutarde, et laisse 3 minutes.'],
      ['Steam or boil the potatoes, adding the beans for the last 8 minutes.', 'Slice the pork and brown for 4 minutes per side.', 'Add the cream and mustard and leave for 3 minutes.'],
    ],
  },
  {
    id: 'pork-ratatouille', meal: 'main', art: 'stew', min: 25,
    name: ['Côte de porc, ratatouille, riz', 'Pork chop, ratatouille and rice'],
    items: { porkChop: 150, ratatouilleVeg: 250, rice: 60, oil: 8 },
    more: ['herbes de Provence, ail, sel', 'mixed herbs, garlic, salt'],
    steps: [
      ['Fais cuire les légumes surgelés 15 à 20 minutes dans la moitié de l’huile avec les herbes.', 'Fais cuire le riz.', 'Fais dorer la côte de porc 5 minutes de chaque côté.'],
      ['Cook the frozen vegetables in half the oil with the herbs for 15 to 20 minutes.', 'Cook the rice.', 'Fry the pork chop for 5 minutes per side.'],
    ],
  },
  {
    id: 'pan-croque', meal: 'main', art: 'toast', min: 10,
    name: ['Croque-monsieur à la poêle et salade', 'Pan-fried ham and cheese toastie with salad'],
    items: { bread: 105, ham: 80, grated: 40, salad: 60, oil: 5 },
    more: ['moutarde, vinaigre', 'mustard, vinegar'],
    steps: [
      ['Étale un peu de moutarde sur le pain, puis ajoute le jambon et le fromage. Referme.', 'Fais dorer à feu doux 3 minutes de chaque côté en appuyant.', 'Sers avec la salade assaisonnée d’huile et de vinaigre.'],
      ['Spread a little mustard on the bread, then add the ham and cheese. Close.', 'Cook over low heat for 3 minutes per side, pressing down.', 'Serve with the lettuce dressed in oil and vinegar.'],
    ],
  },
  {
    id: 'complete-galette', meal: 'main', art: 'pancakes', min: 10,
    name: ['Galettes complètes', 'Ham, egg and cheese buckwheat crepes'],
    items: { buckwheatCrepe: 140, egg: 110, ham: 80, grated: 30, butter: 5, salad: 40 },
    steps: [
      ['Pose une galette dans une poêle beurrée et casse un œuf au milieu.', 'Ajoute le fromage et le jambon autour du jaune.', 'Rabats les bords quand le blanc est cuit. Fais pareil avec la deuxième.'],
      ['Place a crepe in a buttered pan and crack an egg in the middle.', 'Add the cheese and ham around the yolk.', 'Fold in the edges when the white is cooked. Repeat with the second.'],
    ],
  },
  {
    id: 'crustless-quiche', meal: 'main', art: 'gratin', min: 45, prep: true,
    name: ['Quiche sans pâte jambon-poireau', 'Crustless ham and leek quiche'],
    items: { egg: 110, milk: 150, flour: 25, ham: 60, leek: 120, grated: 25, oil: 5 },
    more: ['sel, poivre, muscade', 'salt, pepper, nutmeg'],
    steps: [
      ['Préchauffe le four à 180 °C. Fais fondre le poireau en rondelles 8 minutes dans l’huile.', 'Fouette les œufs, la farine et le lait.', 'Ajoute le jambon, le poireau et le fromage, puis enfourne 30 minutes.'],
      ['Preheat the oven to 180 °C. Soften the sliced leek in the oil for 8 minutes.', 'Whisk the eggs, flour and milk.', 'Add the ham, leek and cheese and bake for 30 minutes.'],
    ],
  },
  {
    id: 'sausage-lentils', meal: 'main', art: 'stew', min: 35, prep: true,
    name: ['Lentilles aux saucisses de volaille', 'Lentils with poultry sausages'],
    items: { lentils: 70, sausage: 70, carrot: 100, onion: 60, oil: 5 },
    more: ['thym, laurier, moutarde', 'thyme, bay leaf, mustard'],
    steps: [
      ['Fais revenir l’oignon et la carotte en rondelles.', 'Ajoute les lentilles, trois fois leur volume d’eau et les herbes. Laisse cuire 25 minutes.', 'Ajoute les saucisses en morceaux les 5 dernières minutes.'],
      ['Fry the onion and sliced carrot.', 'Add the lentils, three times their volume of water and the herbs. Cook for 25 minutes.', 'Add the sliced sausages for the last 5 minutes.'],
    ],
  },
  {
    id: 'cantonese-rice', meal: 'main', art: 'rice', min: 18, prep: true,
    name: ['Riz cantonais', 'Egg fried rice with ham'],
    items: { rice: 80, egg: 110, ham: 60, peas: 80, soySauce: 10, oil: 8 },
    steps: [
      ['Fais cuire le riz et les petits pois. Un reste de riz froid marche encore mieux.', 'Fais une omelette fine et coupe-la en lanières.', 'Fais sauter le tout 3 minutes à feu vif avec le jambon et la sauce soja.'],
      ['Cook the rice and peas. Cold leftover rice works even better.', 'Make a thin omelette and slice it.', 'Stir-fry everything with the ham and soy sauce for 3 minutes over high heat.'],
    ],
  },
  // Poisson
  {
    id: 'tuna-tomato-pasta', meal: 'main', art: 'pasta', min: 15, prep: true,
    name: ['Pâtes thon-tomate', 'Tuna tomato pasta'],
    items: { pasta: 90, tuna: 110, tomatoPulp: 200, onion: 50, oil: 8 },
    more: ['ail, origan, sel', 'garlic, oregano, salt'],
    steps: [
      ['Fais cuire les pâtes.', 'Fais revenir l’oignon, ajoute la tomate et l’origan, et laisse 8 minutes.', 'Ajoute le thon émietté et les pâtes.'],
      ['Cook the pasta.', 'Fry the onion, add the tomatoes and oregano and simmer for 8 minutes.', 'Add the flaked tuna and the pasta.'],
    ],
  },
  {
    id: 'tuna-rice-salad', meal: 'main', art: 'salad', min: 15, prep: true,
    name: ['Salade de riz thon-maïs', 'Tuna and corn rice salad'],
    items: { rice: 70, tuna: 110, corn: 70, tomato: 120, cucumber: 80, oil: 10 },
    more: ['vinaigre, moutarde, sel', 'vinegar, mustard, salt'],
    steps: [
      ['Fais cuire le riz et passe-le sous l’eau froide.', 'Coupe la tomate et le concombre en dés.', 'Mélange tout avec l’huile, le vinaigre et un peu de moutarde.'],
      ['Cook the rice and rinse under cold water.', 'Dice the tomato and cucumber.', 'Mix everything with the oil, vinegar and a little mustard.'],
    ],
  },
  {
    id: 'tuna-wraps', meal: 'main', art: 'wrap', min: 7, raw: true,
    name: ['Wraps au thon sans cuisson', 'No-cook tuna wraps'],
    items: { tortilla: 124, tuna: 110, creamCheese: 30, carrot: 50, salad: 30 },
    more: ['citron, poivre', 'lemon, pepper'],
    steps: [
      ['Mélange le thon et le fromage à tartiner avec un peu de citron.', 'Étale sur les tortillas, puis ajoute la carotte râpée et la salade.', 'Roule serré et coupe en deux.'],
      ['Mix the tuna and cream cheese with a little lemon.', 'Spread on the tortillas, then add the grated carrot and lettuce.', 'Roll tightly and cut in half.'],
    ],
  },
  {
    id: 'chickpea-tuna-salad', meal: 'main', art: 'salad', min: 8, raw: true, prep: true,
    name: ['Salade pois chiches et thon', 'Chickpea tuna salad'],
    items: { chickpeas: 150, tuna: 110, tomato: 120, cucumber: 100, feta: 30, oil: 10 },
    more: ['citron ou vinaigre, cumin', 'lemon or vinegar, cumin'],
    steps: [
      ['Rince les pois chiches.', 'Coupe les légumes et la feta en dés.', 'Mélange avec le thon, l’huile, le citron et le cumin.'],
      ['Rinse the chickpeas.', 'Dice the vegetables and feta.', 'Mix with the tuna, oil, lemon and cumin.'],
    ],
  },
  {
    id: 'tuna-baguette', meal: 'main', art: 'burger', min: 6, raw: true,
    name: ['Sandwich baguette thon-crudités', 'Tuna salad baguette'],
    items: { baguette: 125, tuna: 80, quark: 40, tomato: 60, salad: 20 },
    more: ['moutarde, citron, poivre', 'mustard, lemon, pepper'],
    steps: [
      ['Mélange le thon, le fromage blanc, un peu de moutarde et de citron.', 'Garnis le pain avec la salade, la tomate et le thon.'],
      ['Mix the tuna, quark, a little mustard and lemon.', 'Fill the bread with lettuce, tomato and tuna.'],
    ],
  },
  {
    id: 'tuna-potato-cakes', meal: 'main', art: 'potato', min: 35, prep: true,
    name: ['Galettes thon-pommes de terre', 'Tuna potato cakes'],
    items: { tuna: 110, potato: 220, egg: 55, oats: 20, oil: 10, salad: 60 },
    more: ['persil, sel, poivre', 'parsley, salt, pepper'],
    steps: [
      ['Fais cuire les pommes de terre et écrase-les.', 'Mélange avec le thon, l’œuf et les flocons, puis forme des galettes.', 'Fais dorer 4 minutes de chaque côté et sers avec la salade.'],
      ['Boil and mash the potatoes.', 'Mix with the tuna, egg and oats and shape into cakes.', 'Fry for 4 minutes per side and serve with the lettuce.'],
    ],
  },
  {
    id: 'salmon-rice-beans', meal: 'main', art: 'fish', min: 20,
    name: ['Saumon, riz, haricots verts', 'Salmon, rice and green beans'],
    items: { salmon: 130, rice: 70, greenBeans: 200, oil: 3, lemon: 20 },
    more: ['aneth, sel', 'dill, salt'],
    steps: [
      ['Fais cuire le riz et les haricots.', 'Pose le saumon côté peau dans une poêle chaude 5 minutes, puis retourne-le 3 minutes.', 'Sers avec le citron.'],
      ['Cook the rice and beans.', 'Place the salmon skin-side down in a hot pan for 5 minutes, then flip for 3 minutes.', 'Serve with the lemon.'],
    ],
  },
  {
    id: 'smoked-salmon-bowl', meal: 'main', art: 'rice', min: 15,
    name: ['Poke bowl au saumon fumé', 'Smoked salmon poke bowl'],
    items: { rice: 75, smokedSalmon: 80, avocado: 60, cucumber: 80, carrot: 50, soySauce: 10 },
    more: ['vinaigre de riz ou citron, sésame', 'rice vinegar or lemon, sesame'],
    steps: [
      ['Fais cuire le riz et laisse-le tiédir avec un peu de vinaigre.', 'Coupe le concombre et l’avocat, râpe la carotte.', 'Dispose tout sur le riz avec le saumon et la sauce soja.'],
      ['Cook the rice and let it cool with a little vinegar.', 'Slice the cucumber and avocado, grate the carrot.', 'Arrange everything on the rice with the salmon and soy sauce.'],
    ],
  },
  {
    id: 'smoked-salmon-pasta', meal: 'main', art: 'pasta', min: 13,
    name: ['Pâtes saumon fumé et épinards', 'Smoked salmon and spinach pasta'],
    items: { pasta: 90, smokedSalmon: 70, spinach: 120, cream: 40, lemon: 15 },
    more: ['poivre, aneth', 'pepper, dill'],
    steps: [
      ['Fais cuire les pâtes.', 'Réchauffe les épinards avec la crème 5 minutes.', 'Mélange, puis ajoute le saumon et le citron hors du feu.'],
      ['Cook the pasta.', 'Warm the spinach with the cream for 5 minutes.', 'Combine, then add the salmon and lemon off the heat.'],
    ],
  },
  {
    id: 'fish-parcel', meal: 'main', art: 'fish', min: 30,
    name: ['Papillote de poisson aux légumes', 'Fish and vegetable parcel'],
    items: { whiteFish: 180, zucchini: 150, tomato: 120, rice: 65, oil: 10, lemon: 15 },
    more: ['herbes de Provence, sel', 'mixed herbs, salt'],
    steps: [
      ['Préchauffe le four à 200 °C.', 'Pose les légumes en fines rondelles et le poisson sur du papier cuisson, avec l’huile, le citron et les herbes.', 'Ferme bien, enfourne 20 minutes et sers avec le riz.'],
      ['Preheat the oven to 200 °C.', 'Place thinly sliced vegetables and the fish on baking paper with the oil, lemon and herbs.', 'Seal well, bake for 20 minutes and serve with the rice.'],
    ],
  },
  {
    id: 'fish-coconut-curry', meal: 'main', art: 'stew', min: 20,
    name: ['Curry de poisson coco-épinards', 'Coconut fish and spinach curry'],
    items: { whiteFish: 180, coconutMilk: 80, spinach: 120, onion: 50, rice: 70, oil: 5 },
    more: ['curry, gingembre, sel', 'curry powder, ginger, salt'],
    steps: [
      ['Fais cuire le riz.', 'Fais revenir l’oignon avec le curry, puis ajoute les épinards et le lait de coco.', 'Pose le poisson en gros morceaux, couvre et laisse 8 minutes.'],
      ['Cook the rice.', 'Fry the onion with the curry powder, then add the spinach and coconut milk.', 'Add the fish in large pieces, cover and cook for 8 minutes.'],
    ],
  },
  {
    id: 'fish-fingers-peas', meal: 'main', art: 'potato', min: 25,
    name: ['Poisson pané, purée, petits pois', 'Fish fingers, mash and peas'],
    items: { fishSticks: 140, potato: 250, peas: 150, milk: 60, lemon: 15 },
    more: ['sel, poivre', 'salt, pepper'],
    steps: [
      ['Fais cuire le poisson au four 15 minutes à 210 °C.', 'Fais cuire les pommes de terre et écrase-les avec le lait.', 'Réchauffe les petits pois et sers avec le citron.'],
      ['Bake the fish for 15 minutes at 210 °C.', 'Boil the potatoes and mash with the milk.', 'Heat the peas and serve with the lemon.'],
    ],
  },
  {
    id: 'shrimp-rice-noodles', meal: 'main', art: 'noodles', min: 12,
    name: ['Vermicelles sautés aux crevettes', 'Prawn stir-fried rice vermicelli'],
    items: { riceNoodles: 75, shrimp: 140, wokVeg: 200, soySauce: 15, oil: 5 },
    more: ['ail, citron vert, piment', 'garlic, lime, chilli'],
    steps: [
      ['Fais tremper les vermicelles dans de l’eau bouillante, comme indiqué sur le paquet.', 'Fais sauter les légumes 6 minutes à feu vif, puis les crevettes 2 minutes.', 'Ajoute les vermicelles et la sauce soja.'],
      ['Soak the vermicelli in boiling water as the packet says.', 'Stir-fry the vegetables for 6 minutes over high heat, then the prawns for 2 minutes.', 'Add the vermicelli and soy sauce.'],
    ],
  },
  {
    id: 'garlic-shrimp-rice', meal: 'main', art: 'rice', min: 15,
    name: ['Crevettes à l’ail, courgette, riz', 'Garlic prawns, courgette and rice'],
    items: { shrimp: 150, rice: 75, zucchini: 150, garlic: 6, oil: 10, lemon: 15 },
    more: ['persil, piment, sel', 'parsley, chilli, salt'],
    steps: [
      ['Fais cuire le riz.', 'Fais dorer la courgette en dés 7 minutes dans l’huile.', 'Ajoute l’ail et les crevettes 2 minutes, puis le citron.'],
      ['Cook the rice.', 'Brown the diced courgette in the oil for 7 minutes.', 'Add the garlic and prawns for 2 minutes, then the lemon.'],
    ],
  },
  {
    id: 'sardine-toast', meal: 'main', art: 'toast', min: 6,
    name: ['Tartines de sardines', 'Sardine toast'],
    items: { wholeBread: 80, sardines: 90, tomato: 120, lemon: 15 },
    more: ['moutarde, poivre', 'mustard, pepper'],
    steps: [
      ['Grille le pain.', 'Écrase les sardines avec le citron et un peu de moutarde.', 'Étale et ajoute la tomate en tranches.'],
      ['Toast the bread.', 'Mash the sardines with the lemon and a little mustard.', 'Spread and top with sliced tomato.'],
    ],
  },
  {
    id: 'mackerel-potato-salad', meal: 'main', art: 'salad', min: 25, prep: true,
    name: ['Salade pommes de terre-maquereau', 'Potato and mackerel salad'],
    items: { potato: 250, mackerel: 100, greenBeans: 150, onion: 20 },
    more: ['vinaigre, persil, poivre', 'vinegar, parsley, pepper'],
    steps: [
      ['Fais cuire les pommes de terre 20 minutes, avec les haricots les 8 dernières minutes.', 'Coupe en morceaux et laisse tiédir.', 'Mélange avec le maquereau, sa sauce, l’oignon et un peu de vinaigre.'],
      ['Boil the potatoes for 20 minutes, adding the beans for the last 8.', 'Cut up and let cool a little.', 'Mix with the mackerel, its sauce, the onion and a little vinegar.'],
    ],
  },
  // Sans viande ni poisson
  {
    id: 'red-lentil-dahl', meal: 'main', art: 'stew', min: 25, prep: true,
    name: ['Dahl de lentilles corail', 'Red lentil dahl'],
    items: { redLentils: 80, coconutMilk: 60, tomatoPulp: 150, onion: 50, rice: 60, oil: 5 },
    more: ['curry, gingembre, ail, sel', 'curry powder, ginger, garlic, salt'],
    steps: [
      ['Fais revenir l’oignon avec les épices.', 'Ajoute les lentilles, la tomate et deux verres d’eau. Laisse cuire 15 minutes en remuant.', 'Termine avec le lait de coco et sers avec le riz.'],
      ['Fry the onion with the spices.', 'Add the lentils, tomatoes and two glasses of water. Cook for 15 minutes, stirring.', 'Finish with the coconut milk and serve with the rice.'],
    ],
  },
  {
    id: 'chili-sin-carne', meal: 'main', art: 'stew', min: 25, prep: true,
    name: ['Chili sin carne', 'Chili sin carne'],
    items: { kidneyBeans: 160, corn: 60, tomatoPulp: 200, pepper: 80, onion: 50, rice: 70, oil: 5 },
    more: ['cumin, paprika, piment', 'cumin, paprika, chilli'],
    steps: [
      ['Fais revenir l’oignon et le poivron 5 minutes avec les épices.', 'Ajoute la tomate, les haricots et le maïs. Laisse mijoter 15 minutes.', 'Sers avec le riz.'],
      ['Fry the onion and pepper with the spices for 5 minutes.', 'Add the tomatoes, beans and corn. Simmer for 15 minutes.', 'Serve with the rice.'],
    ],
  },
  {
    id: 'potato-omelette', meal: 'main', art: 'eggs', min: 30, prep: true,
    name: ['Omelette aux pommes de terre', 'Potato omelette'],
    items: { egg: 165, potato: 250, onion: 50, oil: 12, salad: 40 },
    more: ['sel, poivre', 'salt, pepper'],
    steps: [
      ['Coupe les pommes de terre en fines rondelles et fais-les cuire 15 minutes à couvert avec l’oignon et l’huile.', 'Verse les œufs battus dessus et laisse 5 minutes à feu doux.', 'Retourne à l’aide d’une assiette et laisse encore 3 minutes.'],
      ['Thinly slice the potatoes and cook covered with the onion and oil for 15 minutes.', 'Pour over the beaten eggs and leave for 5 minutes over low heat.', 'Flip using a plate and cook for 3 more minutes.'],
    ],
  },
  {
    id: 'tofu-stir-fry', meal: 'main', art: 'rice', min: 18, prep: true,
    name: ['Tofu sauté aux légumes et riz', 'Tofu and vegetable stir-fry with rice'],
    items: { tofu: 150, wokVeg: 200, rice: 70, soySauce: 15, oil: 5, honey: 5 },
    more: ['ail, gingembre', 'garlic, ginger'],
    steps: [
      ['Sèche le tofu dans un torchon et coupe-le en dés.', 'Fais-le dorer 6 minutes, puis ajoute les légumes 6 minutes à feu vif.', 'Ajoute la sauce soja et le miel, et sers avec le riz.'],
      ['Pat the tofu dry and dice it.', 'Brown for 6 minutes, then add the vegetables for 6 minutes over high heat.', 'Add the soy sauce and honey and serve with the rice.'],
    ],
  },
  {
    id: 'smoked-tofu-salad', meal: 'main', art: 'salad', min: 12, raw: true,
    name: ['Salade tofu fumé, avocat, pois chiches', 'Smoked tofu, avocado and chickpea salad'],
    items: { smokedTofu: 120, avocado: 60, chickpeas: 100, salad: 60, tomato: 120, oil: 5 },
    more: ['vinaigre, moutarde', 'vinegar, mustard'],
    steps: [
      ['Coupe le tofu, l’avocat et la tomate en dés.', 'Rince les pois chiches.', 'Mélange avec la salade et la sauce.'],
      ['Dice the tofu, avocado and tomato.', 'Rinse the chickpeas.', 'Toss with the lettuce and dressing.'],
    ],
  },
  {
    id: 'chickpea-spinach-curry', meal: 'main', art: 'stew', min: 20, prep: true,
    name: ['Curry pois chiches-épinards', 'Chickpea and spinach curry'],
    items: { chickpeas: 200, spinach: 150, tomatoPulp: 150, coconutMilk: 50, onion: 50, rice: 60, oil: 5 },
    more: ['curry, ail, sel', 'curry powder, garlic, salt'],
    steps: [
      ['Fais revenir l’oignon avec le curry.', 'Ajoute la tomate, les épinards et les pois chiches. Laisse 12 minutes.', 'Termine avec le lait de coco et sers avec le riz.'],
      ['Fry the onion with the curry powder.', 'Add the tomatoes, spinach and chickpeas. Cook for 12 minutes.', 'Finish with the coconut milk and serve with the rice.'],
    ],
  },
  {
    id: 'lentil-bolognese', meal: 'main', art: 'pasta', min: 25, prep: true,
    name: ['Bolognaise de lentilles corail', 'Red lentil bolognese'],
    items: { pasta: 80, redLentils: 50, tomatoPulp: 250, carrot: 60, onion: 50, parmesan: 15, oil: 5 },
    more: ['origan, ail, sel', 'oregano, garlic, salt'],
    steps: [
      ['Fais revenir l’oignon et la carotte râpée.', 'Ajoute les lentilles, la tomate et un verre d’eau. Laisse 15 minutes en remuant.', 'Sers sur les pâtes avec le parmesan.'],
      ['Fry the onion and grated carrot.', 'Add the lentils, tomatoes and a glass of water. Cook for 15 minutes, stirring.', 'Serve over the pasta with the parmesan.'],
    ],
  },
  {
    id: 'lentil-egg-salad', meal: 'main', art: 'salad', min: 30, prep: true,
    name: ['Salade lentilles, œufs, feta', 'Lentil, egg and feta salad'],
    items: { lentils: 70, egg: 110, tomato: 120, feta: 30, onion: 20, oil: 8 },
    more: ['vinaigre, moutarde, persil', 'vinegar, mustard, parsley'],
    steps: [
      ['Fais cuire les lentilles 20 à 25 minutes à l’eau, puis refroidis-les.', 'Fais cuire les œufs 9 minutes dans l’eau bouillante.', 'Mélange avec la tomate, l’oignon, la feta et la sauce.'],
      ['Boil the lentils for 20 to 25 minutes, then cool.', 'Boil the eggs for 9 minutes.', 'Mix with the tomato, onion, feta and dressing.'],
    ],
  },
  {
    id: 'quinoa-chickpea-bowl', meal: 'main', art: 'salad', min: 20, prep: true,
    name: ['Bol quinoa, pois chiches, feta', 'Quinoa, chickpea and feta bowl'],
    items: { quinoa: 60, chickpeas: 120, cucumber: 100, tomato: 120, feta: 40, oil: 8 },
    more: ['citron, menthe ou persil', 'lemon, mint or parsley'],
    steps: [
      ['Rince le quinoa et fais-le cuire 12 minutes.', 'Coupe les légumes en dés et rince les pois chiches.', 'Mélange tout avec la feta, l’huile et le citron.'],
      ['Rinse the quinoa and cook for 12 minutes.', 'Dice the vegetables and rinse the chickpeas.', 'Mix everything with the feta, oil and lemon.'],
    ],
  },
  {
    id: 'bean-quesadilla', meal: 'main', art: 'wrap', min: 12,
    name: ['Quesadillas haricots-fromage', 'Bean and cheese quesadillas'],
    items: { tortilla: 124, kidneyBeans: 100, grated: 40, tomato: 80, yogurt: 40 },
    more: ['cumin, piment', 'cumin, chilli'],
    steps: [
      ['Écrase les haricots à la fourchette avec les épices.', 'Étale sur la moitié de chaque tortilla, puis ajoute le fromage et la tomate. Plie en deux.', 'Fais dorer 3 minutes de chaque côté et sers avec le yaourt.'],
      ['Mash the beans with a fork and the spices.', 'Spread on half of each tortilla, then add the cheese and tomato. Fold over.', 'Toast for 3 minutes per side and serve with the yogurt.'],
    ],
  },
  {
    id: 'egg-veggie-rice', meal: 'main', art: 'rice', min: 15, prep: true,
    name: ['Riz sauté aux œufs et légumes', 'Vegetable egg fried rice'],
    items: { rice: 75, egg: 165, peas: 60, carrot: 60, soySauce: 15, oil: 5 },
    steps: [
      ['Fais cuire le riz avec les petits pois et la carotte en petits dés.', 'Brouille les œufs dans une grande poêle huilée.', 'Ajoute le riz et la sauce soja, et fais sauter 3 minutes.'],
      ['Cook the rice with the peas and finely diced carrot.', 'Scramble the eggs in a large oiled pan.', 'Add the rice and soy sauce and stir-fry for 3 minutes.'],
    ],
  },
  {
    id: 'broccoli-pasta-bake', meal: 'main', art: 'gratin', min: 30, prep: true,
    name: ['Gratin de pâtes au brocoli', 'Broccoli pasta bake'],
    items: { pasta: 80, broccoli: 200, quark: 120, egg: 55, grated: 35 },
    more: ['muscade, sel, poivre', 'nutmeg, salt, pepper'],
    steps: [
      ['Fais cuire les pâtes, avec le brocoli les 5 dernières minutes.', 'Mélange le fromage blanc, l’œuf et la moitié du fromage.', 'Mets tout dans un plat, ajoute le reste du fromage et enfourne 15 minutes à 200 °C.'],
      ['Cook the pasta, adding the broccoli for the last 5 minutes.', 'Mix the quark, egg and half the cheese.', 'Put everything in a dish, add the rest of the cheese and bake for 15 minutes at 200 °C.'],
    ],
  },
  {
    id: 'cauliflower-gratin', meal: 'main', art: 'gratin', min: 35, prep: true,
    name: ['Gratin de chou-fleur et jambon', 'Cauliflower and ham gratin'],
    items: { cauliflower: 300, ham: 80, milk: 200, flour: 15, butter: 10, grated: 25 },
    more: ['muscade, sel, poivre', 'nutmeg, salt, pepper'],
    steps: [
      ['Fais cuire le chou-fleur 8 minutes à l’eau et égoutte-le bien.', 'Fais fondre le beurre, ajoute la farine, puis le lait petit à petit en fouettant jusqu’à ce que ça épaississe.', 'Mélange avec le jambon, ajoute le fromage et enfourne 15 minutes à 200 °C.'],
      ['Boil the cauliflower for 8 minutes and drain well.', 'Melt the butter, stir in the flour, then whisk in the milk bit by bit until thick.', 'Combine with the ham, top with the cheese and bake for 15 minutes at 200 °C.'],
    ],
  },
  {
    id: 'red-lentil-soup', meal: 'main', art: 'stew', min: 25, prep: true,
    name: ['Soupe lentilles corail-carotte', 'Red lentil and carrot soup'],
    items: { redLentils: 80, carrot: 150, onion: 60, oil: 5, wholeBread: 40 },
    more: ['cumin, bouillon cube, citron', 'cumin, stock cube, lemon'],
    steps: [
      ['Fais revenir l’oignon et les carottes en rondelles avec le cumin.', 'Ajoute les lentilles et trois verres d’eau avec le bouillon. Laisse 18 minutes.', 'Mixe, ajoute un peu de citron et sers avec le pain.'],
      ['Fry the onion and sliced carrots with the cumin.', 'Add the lentils and three glasses of water with the stock. Cook for 18 minutes.', 'Blend, add a little lemon and serve with the bread.'],
    ],
  },
  {
    id: 'butternut-bean-soup', meal: 'main', art: 'stew', min: 30, prep: true,
    name: ['Velouté butternut et haricots blancs', 'Butternut and white bean soup'],
    items: { butternut: 350, whiteBeans: 150, onion: 60, oil: 5, wholeBread: 80, grated: 20 },
    more: ['bouillon cube, muscade', 'stock cube, nutmeg'],
    steps: [
      ['Fais revenir l’oignon, puis ajoute la courge en dés.', 'Couvre d’eau avec le bouillon et laisse 20 minutes. Ajoute les haricots à la fin.', 'Mixe et sers avec le pain et le fromage grillés.'],
      ['Fry the onion, then add the diced squash.', 'Cover with water and stock and cook for 20 minutes. Add the beans at the end.', 'Blend and serve with the bread and melted cheese.'],
    ],
  },
  {
    id: 'stuffed-sweet-potato', meal: 'main', art: 'potato', min: 15,
    name: ['Patate douce farcie au micro-ondes', 'Microwave stuffed sweet potato'],
    items: { sweetPotato: 300, kidneyBeans: 100, corn: 40, quark: 80, grated: 25 },
    more: ['paprika, sel', 'paprika, salt'],
    steps: [
      ['Pique la patate douce avec une fourchette et mets-la 8 à 10 minutes au micro-ondes.', 'Réchauffe les haricots et le maïs avec le paprika.', 'Ouvre la patate, garnis et ajoute le fromage blanc et le fromage râpé.'],
      ['Prick the sweet potato with a fork and microwave for 8 to 10 minutes.', 'Warm the beans and corn with the paprika.', 'Split the potato, fill it and top with the quark and grated cheese.'],
    ],
  },
  {
    id: 'mozzarella-pasta-bake', meal: 'main', art: 'gratin', min: 30, prep: true,
    name: ['Pâtes au four tomate-mozzarella', 'Tomato mozzarella pasta bake'],
    items: { pasta: 90, tomatoPulp: 200, mozzarella: 80, onion: 40, oil: 5 },
    more: ['basilic, ail, sel', 'basil, garlic, salt'],
    steps: [
      ['Fais cuire les pâtes 2 minutes de moins que d’habitude.', 'Fais revenir l’oignon, puis ajoute la tomate 5 minutes.', 'Mélange dans un plat, ajoute la mozzarella et enfourne 12 minutes à 210 °C.'],
      ['Cook the pasta for 2 minutes less than usual.', 'Fry the onion, then add the tomatoes for 5 minutes.', 'Mix in a dish, top with the mozzarella and bake for 12 minutes at 210 °C.'],
    ],
  },
  {
    id: 'pan-gnocchi', meal: 'main', art: 'pasta', min: 12,
    name: ['Gnocchis poêlés tomate-mozza', 'Pan-fried tomato mozzarella gnocchi'],
    items: { gnocchi: 200, tomatoPulp: 150, mozzarella: 60, oil: 5 },
    more: ['basilic, ail', 'basil, garlic'],
    steps: [
      ['Fais dorer les gnocchis 5 minutes dans l’huile, sans les cuire à l’eau.', 'Ajoute la tomate et l’ail 4 minutes.', 'Pose la mozzarella dessus et couvre 2 minutes.'],
      ['Brown the gnocchi in the oil for 5 minutes, no boiling needed.', 'Add the tomatoes and garlic for 4 minutes.', 'Top with the mozzarella and cover for 2 minutes.'],
    ],
  },
  {
    id: 'hummus-pita', meal: 'main', art: 'burger', min: 12,
    name: ['Pitas houmous, œufs durs, crudités', 'Hummus, egg and salad pitas'],
    items: { pita: 160, hummus: 50, egg: 110, tomato: 80, cucumber: 80, salad: 20 },
    more: ['citron, cumin', 'lemon, cumin'],
    steps: [
      ['Fais cuire les œufs 9 minutes dans l’eau bouillante.', 'Réchauffe les pitas et étale le houmous dedans.', 'Garnis avec les œufs en tranches et les légumes.'],
      ['Boil the eggs for 9 minutes.', 'Warm the pitas and spread the hummus inside.', 'Fill with the sliced eggs and vegetables.'],
    ],
  },
  {
    id: 'white-beans-eggs', meal: 'main', art: 'eggs', min: 15,
    name: ['Haricots blancs à la tomate et œufs', 'White beans in tomato sauce with eggs'],
    items: { whiteBeans: 200, tomatoPulp: 200, egg: 110, garlic: 3, oil: 5, wholeBread: 40 },
    more: ['thym, paprika, sel', 'thyme, paprika, salt'],
    steps: [
      ['Fais revenir l’ail, puis ajoute la tomate, les haricots et les épices 6 minutes.', 'Casse les œufs dessus, couvre et laisse 5 minutes.', 'Sers avec le pain.'],
      ['Fry the garlic, then add the tomatoes, beans and spices for 6 minutes.', 'Crack the eggs on top, cover and cook for 5 minutes.', 'Serve with the bread.'],
    ],
  },
  {
    id: 'egg-ramen', meal: 'main', art: 'noodles', min: 12,
    name: ['Ramen express aux œufs', 'Quick egg ramen'],
    items: { noodles: 80, egg: 110, spinach: 100, mushroom: 60, soySauce: 15 },
    more: ['bouillon cube, gingembre, piment', 'stock cube, ginger, chilli'],
    steps: [
      ['Fais bouillir l’eau avec le bouillon, la sauce soja et le gingembre.', 'Ajoute les champignons, les épinards et les nouilles 4 minutes.', 'Fais cuire les œufs 7 minutes à part, coupe-les en deux et pose-les dessus.'],
      ['Boil the water with the stock, soy sauce and ginger.', 'Add the mushrooms, spinach and noodles for 4 minutes.', 'Boil the eggs separately for 7 minutes, halve and place on top.'],
    ],
  },
];

const SNACKS: CatalogRecipe[] = [
  {
    id: 'whey-banana-shake', meal: 'snack', art: 'shake', min: 3, raw: true,
    name: ['Shake whey-banane', 'Whey banana shake'],
    items: { whey: 30, milk: 250, banana: 120 },
    steps: [
      ['Mixe tout 20 secondes.', 'Sans mixeur : secoue la whey et le lait, et mange la banane à côté.'],
      ['Blend everything for 20 seconds.', 'No blender: shake the whey and milk and eat the banana on the side.'],
    ],
  },
  {
    id: 'gainer-shake', meal: 'snack', art: 'shake', min: 4, raw: true,
    name: ['Gainer maison', 'Homemade gainer'],
    items: { oats: 60, milk: 400, banana: 120, peanutButter: 30, whey: 30 },
    steps: [
      ['Mixe les flocons seuls pour en faire une poudre.', 'Ajoute le reste et mixe 30 secondes.', 'À boire en deux fois si c’est trop d’un coup.'],
      ['Blend the oats alone into a powder.', 'Add everything else and blend for 30 seconds.', 'Drink it in two goes if it is too much at once.'],
    ],
  },
  {
    id: 'no-whey-shake', meal: 'snack', art: 'shake', min: 3, raw: true,
    name: ['Shake protéiné sans whey', 'Protein shake without whey'],
    items: { quark: 200, milk: 200, berries: 100, honey: 10 },
    steps: [
      ['Mixe le fromage blanc, le lait, les fruits encore surgelés et le miel.'],
      ['Blend the quark, milk, still-frozen berries and honey.'],
    ],
  },
  {
    id: 'recovery-chocolate-milk', meal: 'snack', art: 'shake', min: 3, raw: true,
    name: ['Lait chocolaté d’après séance', 'Post-workout chocolate milk'],
    items: { milk: 350, cocoa: 10, honey: 15 },
    steps: [
      ['Délaye le cacao et le miel dans un fond de lait tiède.', 'Ajoute le reste du lait froid et secoue.'],
      ['Mix the cocoa and honey into a little warm milk.', 'Add the rest of the milk, cold, and shake.'],
    ],
  },
  {
    id: 'quark-honey-walnut', meal: 'snack', art: 'yogurt', min: 2, raw: true,
    name: ['Fromage blanc, miel et noix', 'Quark with honey and walnuts'],
    items: { quark: 250, honey: 10, walnuts: 20 },
    steps: [
      ['Verse le miel et les noix sur le fromage blanc.'],
      ['Top the quark with the honey and walnuts.'],
    ],
  },
  {
    id: 'quark-applesauce', meal: 'snack', art: 'yogurt', min: 2, raw: true,
    name: ['Fromage blanc, compote, avoine', 'Quark with apple sauce and oats'],
    items: { quark: 250, applesauce: 100, oats: 25 },
    more: ['cannelle', 'cinnamon'],
    steps: [
      ['Mélange le fromage blanc et la compote.', 'Ajoute les flocons et la cannelle.'],
      ['Mix the quark and apple sauce.', 'Top with the oats and cinnamon.'],
    ],
  },
  {
    id: 'quark-fruit-salad', meal: 'snack', art: 'fruit', min: 6, raw: true,
    name: ['Salade de fruits au fromage blanc', 'Fruit salad with quark'],
    items: { quark: 150, kiwi: 70, orange: 130, banana: 60 },
    steps: [
      ['Coupe les fruits en morceaux.', 'Mélange-les et pose le fromage blanc dessus.'],
      ['Cut up the fruit.', 'Mix together and top with the quark.'],
    ],
  },
  {
    id: 'chocolate-quark-mousse', meal: 'snack', art: 'yogurt', min: 5, raw: true, prep: true,
    name: ['Crème choco au fromage blanc', 'Chocolate quark cream'],
    items: { quark: 200, cocoa: 10, honey: 15, darkChocolate: 10 },
    steps: [
      ['Fouette le fromage blanc avec le cacao et le miel jusqu’à ce que ce soit lisse.', 'Râpe le chocolat dessus.'],
      ['Whisk the quark with the cocoa and honey until smooth.', 'Grate the chocolate on top.'],
    ],
  },
  {
    id: 'petit-suisse-berries', meal: 'snack', art: 'yogurt', min: 3, raw: true,
    name: ['Petits-suisses aux fruits rouges', 'Petit-suisse with berries'],
    items: { petitSuisse: 120, berries: 100, honey: 10 },
    steps: [
      ['Décongèle les fruits au frigo, ou 40 secondes au micro-ondes.', 'Mélange avec les petits-suisses et le miel.'],
      ['Thaw the berries in the fridge, or for 40 seconds in the microwave.', 'Mix with the petit-suisse and honey.'],
    ],
  },
  {
    id: 'banana-ice-cream', meal: 'snack', art: 'yogurt', min: 5, raw: true,
    name: ['Glace minute à la banane', 'Instant banana ice cream'],
    items: { banana: 150, quark: 100, cocoa: 5 },
    steps: [
      ['Congèle la banane en rondelles la veille.', 'Mixe-la avec le fromage blanc et le cacao, et mange tout de suite.'],
      ['Freeze the sliced banana the day before.', 'Blend with the quark and cocoa and eat right away.'],
    ],
  },
  {
    id: 'frozen-yogurt-bark', meal: 'snack', art: 'bites', min: 5, raw: true,
    name: ['Plaque glacée yaourt et fruits rouges', 'Frozen yogurt berry bark'],
    items: { greek: 150, berries: 60, honey: 10, almonds: 10 },
    steps: [
      ['Étale le yaourt mélangé au miel sur du papier cuisson.', 'Ajoute les fruits et les amandes hachées.', 'Mets 3 heures au congélateur, puis casse en morceaux.'],
      ['Spread the yogurt mixed with honey on baking paper.', 'Add the berries and chopped almonds.', 'Freeze for 3 hours, then break into pieces.'],
    ],
  },
  {
    id: 'date-energy-balls', meal: 'snack', art: 'bites', min: 12, raw: true, prep: true,
    name: ['Boules d’énergie datte-cacahuète', 'Date and peanut energy balls'],
    items: { dates: 40, oats: 25, peanutButter: 15, cocoa: 5 },
    steps: [
      ['Mixe les dattes, puis ajoute le reste. Un peu d’eau si c’est trop sec.', 'Roule en petites boules et laisse 30 minutes au frigo.', 'Pratique 1 heure avant la séance.'],
      ['Blend the dates, then add the rest. Add a little water if too dry.', 'Roll into small balls and chill for 30 minutes.', 'Handy 1 hour before a workout.'],
    ],
  },
  {
    id: 'banana-oat-bars', meal: 'snack', art: 'bites', min: 30, prep: true,
    name: ['Barres avoine-banane', 'Banana oat bars'],
    items: { oats: 50, banana: 80, peanutButter: 15, darkChocolate: 10 },
    steps: [
      ['Préchauffe le four à 180 °C. Écrase la banane.', 'Mélange avec les flocons, le beurre de cacahuète et le chocolat haché.', 'Tasse dans un petit plat, enfourne 20 minutes et coupe une fois froid.'],
      ['Preheat the oven to 180 °C. Mash the banana.', 'Mix with the oats, peanut butter and chopped chocolate.', 'Press into a small dish, bake for 20 minutes and cut once cool.'],
    ],
  },
  {
    id: 'oat-apple-cookies', meal: 'snack', art: 'bites', min: 25, prep: true,
    name: ['Cookies avoine, compote, raisins', 'Oat, apple sauce and raisin cookies'],
    items: { oats: 50, applesauce: 70, raisins: 15, egg: 27 },
    more: ['cannelle, levure chimique', 'cinnamon, baking powder'],
    steps: [
      ['Préchauffe le four à 180 °C.', 'Mélange tout et laisse reposer 5 minutes.', 'Forme des petits tas aplatis et enfourne 15 minutes.'],
      ['Preheat the oven to 180 °C.', 'Mix everything and rest for 5 minutes.', 'Shape flat little mounds and bake for 15 minutes.'],
    ],
  },
  {
    id: 'mug-cake', meal: 'snack', art: 'bites', min: 5,
    name: ['Mug cake choco-banane', 'Chocolate banana mug cake'],
    items: { egg: 55, oats: 30, cocoa: 8, banana: 60, quark: 40 },
    more: ['levure chimique', 'baking powder'],
    steps: [
      ['Écrase la banane dans une grande tasse et ajoute le reste avec une pincée de levure.', 'Mets 1 min 30 à 2 minutes au micro-ondes.', 'Laisse reposer 1 minute.'],
      ['Mash the banana in a large mug and add the rest with a pinch of baking powder.', 'Microwave for 1 min 30 to 2 minutes.', 'Let it rest for 1 minute.'],
    ],
  },
  {
    id: 'whey-pancakes', meal: 'snack', art: 'pancakes', min: 10,
    name: ['Pancakes à la whey', 'Whey pancakes'],
    items: { whey: 30, egg: 55, banana: 60, oats: 25, oil: 3 },
    steps: [
      ['Mixe tout. Ajoute un peu d’eau si la pâte est trop épaisse.', 'Fais cuire à feu doux 2 minutes de chaque côté : la whey brunit vite.'],
      ['Blend everything. Add a little water if the batter is too thick.', 'Cook over low heat for 2 minutes per side: whey browns fast.'],
    ],
  },
  {
    id: 'peanut-rice-cakes', meal: 'snack', art: 'toast', min: 3, raw: true,
    name: ['Galettes de riz cacahuète-banane', 'Peanut banana rice cakes'],
    items: { riceCake: 27, peanutButter: 20, banana: 60 },
    steps: [
      ['Étale le beurre de cacahuète sur les galettes.', 'Ajoute la banane en rondelles.'],
      ['Spread the peanut butter on the rice cakes.', 'Top with sliced banana.'],
    ],
  },
  {
    id: 'tuna-rice-cakes', meal: 'snack', art: 'toast', min: 4, raw: true,
    name: ['Galettes de riz au thon', 'Tuna rice cakes'],
    items: { riceCake: 27, tuna: 70, quark: 40, cucumber: 60 },
    more: ['citron, poivre', 'lemon, pepper'],
    steps: [
      ['Mélange le thon, le fromage blanc et le citron.', 'Étale sur les galettes et ajoute le concombre.'],
      ['Mix the tuna, quark and lemon.', 'Spread on the rice cakes and top with cucumber.'],
    ],
  },
  {
    id: 'apple-peanut', meal: 'snack', art: 'fruit', min: 2, raw: true,
    name: ['Pomme et beurre de cacahuète', 'Apple and peanut butter'],
    items: { apple: 180, peanutButter: 20 },
    steps: [
      ['Coupe la pomme en quartiers et trempe-les dans le beurre de cacahuète.'],
      ['Cut the apple into wedges and dip in the peanut butter.'],
    ],
  },
  {
    id: 'banana-almonds', meal: 'snack', art: 'fruit', min: 1, raw: true,
    name: ['Banane et amandes', 'Banana and almonds'],
    items: { banana: 120, almonds: 25 },
    steps: [
      ['Rien à préparer : ça tient dans un sac de sport.'],
      ['Nothing to prepare: it fits in a gym bag.'],
    ],
  },
  {
    id: 'boiled-eggs-tomato', meal: 'snack', art: 'eggs', min: 11, prep: true,
    name: ['Œufs durs et tomates cerises', 'Boiled eggs and cherry tomatoes'],
    items: { egg: 110, cherryTomato: 120 },
    more: ['sel, paprika', 'salt, paprika'],
    steps: [
      ['Fais cuire les œufs 9 minutes dans l’eau bouillante.', 'Passe-les sous l’eau froide et épluche-les.', 'Garde-les avec leur coquille si tu les prépares à l’avance.'],
      ['Boil the eggs for 9 minutes.', 'Cool under cold water and peel.', 'Keep them in their shells if making ahead.'],
    ],
  },
  {
    id: 'turkey-rolls', meal: 'snack', art: 'wrap', min: 5, raw: true,
    name: ['Roulés de dinde au fromage frais', 'Turkey and cream cheese rolls'],
    items: { turkeyHam: 90, creamCheese: 25, cucumber: 80 },
    more: ['ciboulette, poivre', 'chives, pepper'],
    steps: [
      ['Étale le fromage sur les tranches de dinde.', 'Pose un bâtonnet de concombre et roule.'],
      ['Spread the cheese on the turkey slices.', 'Add a cucumber stick and roll up.'],
    ],
  },
  {
    id: 'turkey-sandwich', meal: 'snack', art: 'toast', min: 4, raw: true,
    name: ['Petit sandwich à la dinde', 'Small turkey sandwich'],
    items: { bread: 70, turkeyHam: 60, creamCheese: 15, salad: 15 },
    steps: [
      ['Étale le fromage sur le pain.', 'Ajoute la dinde et la salade, puis referme.'],
      ['Spread the cheese on the bread.', 'Add the turkey and lettuce, then close.'],
    ],
  },
  {
    id: 'roasted-chickpeas', meal: 'snack', art: 'bites', min: 35,
    name: ['Pois chiches grillés', 'Roasted chickpeas'],
    items: { chickpeas: 130, oil: 5 },
    more: ['paprika, sel, ail en poudre', 'paprika, salt, garlic powder'],
    steps: [
      ['Préchauffe le four à 200 °C. Sèche bien les pois chiches.', 'Mélange avec l’huile et les épices.', 'Enfourne 30 minutes en remuant à mi-cuisson.'],
      ['Preheat the oven to 200 °C. Dry the chickpeas well.', 'Toss with the oil and spices.', 'Roast for 30 minutes, stirring halfway.'],
    ],
  },
  {
    id: 'hummus-carrots', meal: 'snack', art: 'salad', min: 4, raw: true,
    name: ['Bâtonnets de carotte et houmous', 'Carrot sticks and hummus'],
    items: { carrot: 160, hummus: 50 },
    steps: [
      ['Coupe les carottes en bâtonnets et trempe-les dans le houmous.'],
      ['Cut the carrots into sticks and dip in the hummus.'],
    ],
  },
];

export const CATALOG: CatalogRecipe[] = [...BREAKFAST, ...MAINS, ...SNACKS];
