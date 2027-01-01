/**
 * Nutrition : journal alimentaire, recherche d'aliments, objectifs du jour.
 *
 * - Aliments : table Ciqual 2020 de l'ANSES (licence ouverte Etalab), valeurs pour 100 g.
 * - Produits emballés : Open Food Facts (base collaborative, licence ODbL), par code-barres.
 *   Seul le code-barres part vers Open Food Facts, rien de personnel.
 * - Repas écrit en toutes lettres : lu sur l'appareil (src/lib/meal-text.ts), sans IA.
 * - Photo de repas : estimée par IA côté serveur (fonction meal-photo), 3 par jour. La photo
 *   n'est pas gardée. L'utilisateur relit et corrige toujours avant d'enregistrer.
 * - Photo du tableau nutritionnel d'un produit inconnu : même fonction, quota à part (1 par jour).
 * Le journal est une donnée de santé : enregistré seulement avec le consentement (vérifié par la base).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Sex } from '@/lib/account';
import { localDay } from '@/lib/day';
import { commonByCode, fuzzyCommon, gramsFor, parseMeal, type ParsedItem, type TextLang } from '@/lib/meal-text';
import { supabase } from '@/lib/supabase';

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner', 'snack'];
export type EntrySource = 'ciqual' | 'off' | 'ai' | 'manual';
export type NutritionGoal = 'lose' | 'maintain' | 'gain';
export const NUTRITION_GOALS: NutritionGoal[] = ['lose', 'maintain', 'gain'];
export const AI_PER_DAY = 3;
export const LABEL_PER_DAY = 1;
/** Marge autour de l'objectif : personne ne tombe pile dessus, et le calcul est lui-même une estimation. */
export const KCAL_MARGIN = 200;

/** Valeurs pour 100 g. */
export type Per100 = { kcal: number; protein: number; carbs: number; fat: number };

export type Food = Per100 & { code: number; nameFr: string; nameEn: string | null };

export type MealEntry = {
  id: string;
  eatenOn: string;
  meal: Meal;
  name: string;
  grams: number | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  source: EntrySource;
  foodCode: number | null;
  barcode: string | null;
};

export type NewEntry = Omit<MealEntry, 'id'>;

export type Totals = { kcal: number; protein: number; carbs: number; fat: number };
export const ZERO: Totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Valeurs d'une portion à partir des valeurs pour 100 g. */
export function portion(p: Per100, grams: number): Totals {
  const f = grams / 100;
  return { kcal: r1(p.kcal * f), protein: r1(p.protein * f), carbs: r1(p.carbs * f), fat: r1(p.fat * f) };
}

export function sum(entries: { kcal: number; protein: number; carbs: number; fat: number }[]): Totals {
  return entries.reduce(
    (a, e) => ({ kcal: a.kcal + e.kcal, protein: a.protein + e.protein, carbs: a.carbs + e.carbs, fat: a.fat + e.fat }),
    ZERO,
  );
}

/** Repas proposé selon l'heure. */
export function mealForNow(d = new Date()): Meal {
  const h = d.getHours();
  if (h >= 5 && h < 11) return 'breakfast';
  if (h >= 11 && h < 15) return 'lunch';
  if (h >= 18 && h < 23) return 'dinner';
  return 'snack';
}

// ---------------------------------------------------------------------------
// Objectifs du jour
// ---------------------------------------------------------------------------

export type TargetInput = {
  sex: Sex | null;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  daysPerWeek: number | null;
  goal: NutritionGoal;
  /** chiffres tapés par la personne : ils remplacent le calcul */
  own: Totals | null;
};

/** kcal : le milieu de la fourchette ; low et high : ses bords (± 200 kcal, sans passer sous le minimum). */
export type Targets = Totals & { low: number; high: number };

/** Calories apportées par les macros. */
export const macroKcal = (m: { protein: number; carbs: number; fat: number }) => m.protein * 4 + m.carbs * 4 + m.fat * 9;

/** Le plus bas qu'on accepte : 1 200 kcal (femme) ou 1 500 kcal (homme). Avant 18 ans, pas moins que le maintien. */
export function minKcal(i: TargetInput): number {
  const floor = i.sex === 'male' ? 1500 : 1200;
  if (i.age === null || i.age >= 18) return floor;
  return Math.max(floor, targets({ ...i, goal: 'maintain', own: null })?.kcal ?? floor);
}

/**
 * Besoins estimés : métabolisme de base de Mifflin-St Jeor × facteur d'activité (selon les séances
 * par semaine), puis ajusté à l'objectif. Protéines 1,6 g/kg (2 g/kg en perte de poids pour garder
 * le muscle), lipides 25 % des calories, glucides pour le reste.
 * Garde-fous : jamais sous 1 200 kcal (femme) ou 1 500 kcal (homme), pas de déficit avant 18 ans.
 * Renvoie null s'il manque le poids, la taille ou l'âge, sauf avec ses propres chiffres.
 */
export function targets(i: TargetInput): Targets | null {
  if (i.own) {
    const min = minKcal(i);
    const kcal = Math.max(min, i.own.kcal);
    return { ...i.own, kcal, low: Math.max(min, kcal - KCAL_MARGIN), high: kcal + KCAL_MARGIN };
  }
  if (!i.weightKg || !i.heightCm || !i.age) return null;
  const sexTerm = i.sex === 'male' ? 5 : i.sex === 'female' ? -161 : -78;
  const bmr = 10 * i.weightKg + 6.25 * i.heightCm - 5 * i.age + sexTerm;
  const days = i.daysPerWeek ?? 3;
  const factor = days <= 1 ? 1.2 : days <= 3 ? 1.375 : days <= 5 ? 1.55 : 1.725;
  const tdee = bmr * factor;
  const goal = i.age < 18 && i.goal === 'lose' ? 'maintain' : i.goal;
  const floor = i.sex === 'male' ? 1500 : 1200;
  let kcal = goal === 'lose' ? tdee * 0.85 : goal === 'gain' ? tdee * 1.1 : tdee;
  kcal = Math.max(floor, Math.round(kcal / 10) * 10);
  const protein = Math.round(i.weightKg * (goal === 'lose' ? 2 : 1.6));
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return {
    kcal,
    protein,
    carbs,
    fat,
    low: Math.max(floor, kcal - KCAL_MARGIN),
    high: kcal + KCAL_MARGIN,
  };
}

/** Où en est la journée par rapport à la fourchette. */
export function kcalStatus(kcal: number, t: Targets): 'under' | 'in' | 'over' {
  return Math.round(kcal) < t.low ? 'under' : Math.round(kcal) > t.high ? 'over' : 'in';
}

/**
 * Les calories collent-elles aux macros ? (4 kcal par g de protéines et de glucides, 9 par g de lipides.)
 * Large exprès : fibres, alcool et arrondis créent de vrais écarts. Sert à repérer une faute de frappe.
 */
export function plausible(p: Per100): boolean {
  if (p.kcal > 900 || p.protein + p.carbs + p.fat > 101) return false;
  const fromMacros = p.protein * 4 + p.carbs * 4 + p.fat * 9;
  return Math.abs(fromMacros - p.kcal) <= Math.max(40, p.kcal * 0.3);
}

// ---------------------------------------------------------------------------
// Recherche : Ciqual et Open Food Facts
// ---------------------------------------------------------------------------

/** Minuscules sans accents, comme la colonne « search » de la base. */
export function normalizeQuery(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[%_\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

type FoodRow = { code: number; name_fr: string; name_en: string | null; kcal: number | string; protein: number | string | null; carbs: number | string | null; fat: number | string | null };
const n = (v: number | string | null | undefined) => (v === null || v === undefined || v === '' ? 0 : Number(v) || 0);

/** Aliments Ciqual dont le nom contient la recherche. null si hors ligne. */
export async function searchFoods(query: string): Promise<Food[] | null> {
  const q = normalizeQuery(query);
  if (q.length < 2) return [];
  const { data, error } = await supabase.rpc('search_foods', { q, lim: 30 });
  if (error) return null;
  return (data as FoodRow[]).map(toFood);
}

export type Product = Per100 & { barcode: string; name: string; brand: string | null; serving: number | null };

export const isBarcode = (s: string) => /^[0-9]{8,14}$/.test(s);

/** Produit emballé par code-barres (Open Food Facts). 'none' s'il est inconnu ou sans calories. */
export async function fetchProduct(barcode: string, lang: string): Promise<Product | 'none' | 'offline'> {
  if (!isBarcode(barcode)) return 'none';
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=product_name,product_name_fr,product_name_en,brands,nutriments,serving_quantity`,
    );
    if (res.status === 404) return 'none';
    if (!res.ok) return 'offline';
    const body = (await res.json()) as {
      status?: number;
      product?: {
        product_name?: string;
        product_name_fr?: string;
        product_name_en?: string;
        brands?: string;
        serving_quantity?: number | string;
        nutriments?: Record<string, number | string | undefined>;
      };
    };
    const p = body.product;
    const nu = p?.nutriments ?? {};
    const kcal100 = nu['energy-kcal_100g'] ?? (nu['energy_100g'] !== undefined ? n(nu['energy_100g']) / 4.184 : undefined);
    if (!p || body.status === 0 || kcal100 === undefined) return 'none';
    const name =
      (lang === 'en' ? p.product_name_en || p.product_name : p.product_name_fr || p.product_name) || p.product_name_en || '';
    const serving = n(p.serving_quantity);
    return {
      barcode,
      name: name.trim().slice(0, 100) || barcode,
      brand: p.brands?.split(',')[0]?.trim().slice(0, 40) || null,
      kcal: Math.round(n(kcal100) * 10) / 10,
      protein: n(nu['proteins_100g']),
      carbs: n(nu['carbohydrates_100g']),
      fat: n(nu['fat_100g']),
      serving: serving > 0 && serving <= 2000 ? serving : null,
    };
  } catch {
    return 'offline';
  }
}

/** Produit inconnu d'Open Food Facts mais déjà recopié par la personne : on reprend ses propres valeurs. */
export async function fetchOwnProduct(barcode: string): Promise<(Per100 & { name: string; grams: number }) | null> {
  const { data, error } = await supabase
    .from('meal_entries')
    .select('name, grams, kcal, protein, carbs, fat')
    .eq('barcode', barcode)
    .eq('source', 'manual')
    .not('grams', 'is', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  const grams = n(data.grams);
  const f = grams > 0 ? 100 / grams : 0;
  if (!f) return null;
  return { name: data.name, grams, kcal: r1(n(data.kcal) * f), protein: r1(n(data.protein) * f), carbs: r1(n(data.carbs) * f), fat: r1(n(data.fat) * f) };
}

// ---------------------------------------------------------------------------
// Repas écrit en toutes lettres
// ---------------------------------------------------------------------------

/** Un aliment lu dans le texte, avec les autres aliments de la table qui pourraient convenir. */
export type TextItem = Food & { name: string; grams: number; options: Food[]; doubt: boolean };
/** Aliments trouvés, et ce qui n'est pas dans la table. */
export type TextResult = { items: TextItem[]; unknown: string[] };

const FOOD_COLUMNS = 'code, name_fr, name_en, kcal, protein, carbs, fat';
const toFood = (r: FoodRow): Food => ({
  code: r.code,
  nameFr: r.name_fr,
  nameEn: r.name_en,
  kcal: n(r.kcal),
  protein: n(r.protein),
  carbs: n(r.carbs),
  fat: n(r.fat),
});
const MAX_OPTIONS = 6;

type Match = { food: Food; missing: number };

/** Choisit l'aliment de la table : celui du dictionnaire, sinon celui qui contient tous les mots, sinon le plus proche. */
export function chooseFood(it: ParsedItem, matches: Match[], byCode: Map<number, Food>): TextItem | null {
  const full = matches.find((m) => m.missing === 0)?.food;
  const typo = it.exact || full ? null : fuzzyCommon(it.query);
  const code = it.exact ? it.code : full ? full.code : (typo?.code ?? it.code);
  const food = (code !== null ? byCode.get(code) : undefined) ?? full ?? matches[0]?.food;
  if (!food) return null;
  const common = commonByCode(food.code);
  const { grams, sure } = it.weighed || it.exact ? it : gramsFor(it, common);
  const variants = [common?.raw, common?.cooked, common?.code, ...it.variants].flatMap((c) => (c ? (byCode.get(c) ?? []) : []));
  const options = [food, ...variants, ...matches.map((m) => m.food)].filter((f, i, all) => all.findIndex((x) => x.code === f.code) === i);
  return { ...food, name: it.name, grams, options: options.slice(0, MAX_OPTIONS), doubt: !sure || (!it.exact && !full) };
}

/** Lit « 1 banane, 1 steak de 300 g » et trouve les valeurs de chaque aliment. null si hors ligne. */
export async function readMealText(text: string, lang: TextLang): Promise<TextResult | null> {
  const parsed = parseMeal(text, lang);
  if (!parsed.length) return { items: [], unknown: [] };
  const { data, error } = await supabase.rpc('match_foods', { names: parsed.map((p) => p.query), lim: MAX_OPTIONS });
  if (error) return null;
  const rows = data as (FoodRow & { idx: number; missing: number })[];
  const byCode = new Map(rows.map((r) => [r.code, toFood(r)]));
  const codes = new Set<number>();
  for (const p of parsed) for (const c of [p.code, ...p.variants, fuzzyCommon(p.query)?.code]) if (c) codes.add(c);
  for (const c of [...codes, ...byCode.keys()]) {
    const common = commonByCode(c);
    for (const x of [common?.code, common?.raw, common?.cooked]) if (x) codes.add(x);
  }
  const lacking = [...codes].filter((c) => !byCode.has(c));
  if (lacking.length) {
    const more = await supabase.from('foods').select(FOOD_COLUMNS).in('code', lacking);
    if (more.error) return null;
    for (const r of more.data as FoodRow[]) byCode.set(r.code, toFood(r));
  }
  const items: TextItem[] = [];
  const unknown: string[] = [];
  parsed.forEach((p, i) => {
    const matches = rows.filter((r) => r.idx === i + 1).map((r) => ({ food: toFood(r), missing: r.missing }));
    const item = chooseFood(p, matches, byCode);
    if (item) items.push(item);
    else unknown.push(p.name);
  });
  return { items, unknown };
}

// ---------------------------------------------------------------------------
// Photo de repas par IA
// ---------------------------------------------------------------------------

export type AiItem = Per100 & { name: string; grams: number; foodCode: number | null };
const AI_ERRORS = ['daily_limit', 'attempt_limit', 'global_limit', 'consent_required', 'ai_unavailable', 'bad_image'] as const;
type AiError = (typeof AI_ERRORS)[number] | 'cancel' | 'error';
export type AiResult = { ok: true; items: AiItem[]; remaining: number } | { ok: false; error: AiError | 'no_food' };

/** Prend (ou choisit) une photo, la réduit à `max` pixels et l'envoie à la fonction meal-photo. */
async function askPhoto<T>(
  source: 'camera' | 'library',
  max: number,
  body: { lang: string; kind?: 'label' },
): Promise<{ data: T | null } | { error: AiError }> {
  const pick = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const res = await pick({ mediaTypes: ['images'], quality: 1 }).catch(() => null);
  if (!res || res.canceled || !res.assets?.[0]) return { error: 'cancel' };
  const asset = res.assets[0];
  let image: string | undefined;
  try {
    const ctx = ImageManipulator.manipulate(asset.uri);
    const { width, height } = asset;
    if (width && height && Math.max(width, height) > max)
      ctx.resize(width >= height ? { width: max } : { height: max });
    const rendered = await ctx.renderAsync();
    image = (await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true })).base64;
  } catch {
    return { error: 'bad_image' };
  }
  if (!image) return { error: 'bad_image' };

  const { data, error } = await supabase.functions.invoke<T>('meal-photo', { method: 'POST', body: { image, ...body } });
  if (!error) return { data };
  let code = 'error';
  try {
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') code = ((await ctx.json()) as { error?: string }).error ?? 'error';
  } catch {
    code = 'error';
  }
  return { error: AI_ERRORS.find((e) => e === code) ?? 'error' };
}

/** Photo du repas : aliments et quantités estimés. */
export async function analyzeMealPhoto(source: 'camera' | 'library', lang: string): Promise<AiResult> {
  type ServerItem = { name: string; grams: number; kcal100: number; protein100: number; carbs100: number; fat100: number; foodCode: number | null };
  const res = await askPhoto<{ items: ServerItem[]; remaining?: number; noFood?: boolean }>(source, 768, { lang });
  if ('error' in res) return { ok: false, error: res.error };
  const { data } = res;
  if (!data || data.noFood || !data.items?.length) return { ok: false, error: 'no_food' };
  const items: AiItem[] = data.items.map((it) => ({
    name: String(it.name).slice(0, 120),
    grams: n(it.grams),
    kcal: n(it.kcal100),
    protein: n(it.protein100),
    carbs: n(it.carbs100),
    fat: n(it.fat100),
    foodCode: typeof it.foodCode === 'number' ? it.foodCode : null,
  }));
  return { ok: true, items, remaining: data.remaining ?? 0 };
}

/** Valeurs lues sur un emballage ; null = illisible, à compléter par la personne. */
export type LabelValues = { name: string; serving: number | null } & Record<keyof Per100, number | null>;
export type LabelResult = { ok: true; label: LabelValues; remaining: number } | { ok: false; error: AiError | 'no_label' };

/** Photo du tableau nutritionnel (petits caractères : image un peu plus grande que pour un repas). */
export async function readLabelPhoto(source: 'camera' | 'library', lang: string): Promise<LabelResult> {
  type ServerLabel = { name?: string; kcal100: number | null; protein100: number | null; carbs100: number | null; fat100: number | null; serving: number | null };
  const res = await askPhoto<{ label?: ServerLabel; remaining?: number }>(source, 1280, { lang, kind: 'label' });
  if ('error' in res) return { ok: false, error: res.error };
  const l = res.data?.label;
  if (!l) return { ok: false, error: 'no_label' };
  return {
    ok: true,
    label: { name: String(l.name ?? '').slice(0, 80), kcal: l.kcal100, protein: l.protein100, carbs: l.carbs100, fat: l.fat100, serving: l.serving },
    remaining: res.data?.remaining ?? 0,
  };
}

const utcDay = () => new Date().toISOString().slice(0, 10);

/** Analyses restantes aujourd'hui (jour UTC, comme le serveur). */
export async function fetchAiRemaining(): Promise<number | null> {
  const { data, error } = await supabase.from('ai_photo_usage').select('successes').eq('day', utcDay()).maybeSingle();
  if (error) return null;
  return Math.max(0, AI_PER_DAY - ((data?.successes as number | undefined) ?? 0));
}

/** Lectures de tableau nutritionnel restantes. null = inconnu (hors ligne) : la photo n'est pas proposée. */
export async function fetchLabelRemaining(): Promise<number | null> {
  const { data, error } = await supabase.from('ai_photo_usage').select('label_successes').eq('day', utcDay()).maybeSingle();
  if (error) return null;
  return Math.max(0, LABEL_PER_DAY - ((data?.label_successes as number | undefined) ?? 0));
}

// ---------------------------------------------------------------------------
// Journal (stocké dans Supabase, copie sur l'appareil pour l'affichage hors ligne)
// ---------------------------------------------------------------------------

type Row = {
  id: string;
  eaten_on: string;
  meal: Meal;
  name: string;
  grams: number | string | null;
  kcal: number | string;
  protein: number | string | null;
  carbs: number | string | null;
  fat: number | string | null;
  source: EntrySource;
  food_code: number | null;
  barcode: string | null;
};
const COLUMNS = 'id, eaten_on, meal, name, grams, kcal, protein, carbs, fat, source, food_code, barcode';

const fromRow = (r: Row): MealEntry => ({
  id: r.id,
  eatenOn: r.eaten_on,
  meal: r.meal,
  name: r.name,
  grams: r.grams === null ? null : n(r.grams),
  kcal: n(r.kcal),
  protein: n(r.protein),
  carbs: n(r.carbs),
  fat: n(r.fat),
  source: r.source,
  foodCode: r.food_code,
  barcode: r.barcode,
});

const clampNum = (v: number, max: number) => Math.min(max, Math.max(0, r1(v)));

const toRow = (e: NewEntry) => ({
  eaten_on: e.eatenOn,
  meal: e.meal,
  name: e.name.trim().slice(0, 120) || '?',
  grams: e.grams && e.grams > 0 ? Math.min(5000, r1(e.grams)) : null,
  kcal: clampNum(e.kcal, 10000),
  protein: clampNum(e.protein, 1000),
  carbs: clampNum(e.carbs, 1000),
  fat: clampNum(e.fat, 1000),
  source: e.source,
  food_code: e.foodCode,
  barcode: e.barcode && /^[0-9]{6,14}$/.test(e.barcode) ? e.barcode : null,
});

export type SaveResult = { ok: true } | { ok: false; error: 'limit' | 'consent' | 'offline' };

function errorOf(message: string | undefined): 'limit' | 'consent' | 'offline' {
  if (message?.includes('meal_limit_reached')) return 'limit';
  if (message?.includes('row-level security')) return 'consent';
  return 'offline';
}

/** Un aliment déjà utilisé, pour le rajouter en un geste. */
export type Recent = Per100 & { key: string; name: string; grams: number; source: EntrySource; foodCode: number | null; barcode: string | null };
const MAX_RECENT = 20;

type State = {
  userId: string | null;
  /** entrées par jour (AAAA-MM-JJ), on garde les 14 derniers jours chargés */
  days: Record<string, MealEntry[]>;
  goal: NutritionGoal;
  /** chiffres de son propre programme, gardés même quand on revient au calcul */
  own: Totals | null;
  useOwn: boolean;
  recent: Recent[];
  load: (userId: string, day: string) => Promise<boolean>;
  add: (userId: string, entries: NewEntry[]) => Promise<SaveResult>;
  setGrams: (entry: MealEntry, grams: number) => Promise<boolean>;
  setMeal: (entry: MealEntry, meal: Meal) => Promise<boolean>;
  remove: (entry: MealEntry) => Promise<boolean>;
  /** shaker renommé : ses lignes déjà notées suivent, sinon il repartirait à 0 dans la journée */
  renameShake: (from: string, to: string) => Promise<void>;
  /** retire un plat des récents (recette modifiée ou supprimée : ses valeurs ont changé) */
  forget: (name: string) => void;
  setGoal: (goal: NutritionGoal) => void;
  setOwn: (own: Totals) => void;
  clear: () => void;
};

function keepRecentDays(days: Record<string, MealEntry[]>): Record<string, MealEntry[]> {
  const keys = Object.keys(days).sort().reverse().slice(0, 14);
  return Object.fromEntries(keys.map((k) => [k, days[k]]));
}

function per100Of(e: MealEntry): Per100 | null {
  if (!e.grams) return null;
  const f = 100 / e.grams;
  return { kcal: e.kcal * f, protein: e.protein * f, carbs: e.carbs * f, fat: e.fat * f };
}

export const useNutrition = create<State>()(
  persist(
    (set, get) => ({
      userId: null,
      days: {},
      goal: 'maintain',
      own: null,
      useOwn: false,
      recent: [],

      load: async (userId, day) => {
        if (get().userId !== userId) set({ userId, days: {}, recent: [] });
        const { data, error } = await supabase
          .from('meal_entries')
          .select(COLUMNS)
          .eq('eaten_on', day)
          .order('created_at');
        if (error) return false;
        set((st) => ({ days: keepRecentDays({ ...st.days, [day]: (data as Row[]).map(fromRow) }) }));
        return true;
      },

      add: async (userId, entries) => {
        if (!entries.length) return { ok: true };
        const { data, error } = await supabase.from('meal_entries').insert(entries.map(toRow)).select(COLUMNS);
        if (error || !data) return { ok: false, error: errorOf(error?.message) };
        const added = (data as Row[]).map(fromRow);
        set((st) => {
          const days = { ...st.days };
          for (const e of added) days[e.eatenOn] = [...(days[e.eatenOn] ?? []), e];
          // aliments récents (sauf estimations IA, trop approximatives pour être réutilisées telles quelles)
          let recent = [...st.recent];
          for (const e of added) {
            const p = per100Of(e);
            if (!p || e.source === 'ai') continue;
            const key = e.foodCode ? `c${e.foodCode}` : e.barcode ? `b${e.barcode}` : `m${e.name.toLowerCase()}`;
            recent = [
              { key, name: e.name, grams: e.grams ?? 100, source: e.source, foodCode: e.foodCode, barcode: e.barcode, ...p },
              ...recent.filter((r) => r.key !== key),
            ].slice(0, MAX_RECENT);
          }
          return { userId, days: keepRecentDays(days), recent };
        });
        return { ok: true };
      },

      setGrams: async (entry, grams) => {
        const p = per100Of(entry);
        if (!p || grams <= 0) return false;
        const g = Math.min(5000, grams);
        const v = portion(p, g);
        const patch = { grams: r1(g), kcal: clampNum(v.kcal, 10000), protein: clampNum(v.protein, 1000), carbs: clampNum(v.carbs, 1000), fat: clampNum(v.fat, 1000) };
        const { error } = await supabase.from('meal_entries').update(patch).eq('id', entry.id);
        if (error) return false;
        set((st) => ({
          days: {
            ...st.days,
            [entry.eatenOn]: (st.days[entry.eatenOn] ?? []).map((e) => (e.id === entry.id ? { ...e, ...patch } : e)),
          },
        }));
        return true;
      },

      setMeal: async (entry, meal) => {
        const { error } = await supabase.from('meal_entries').update({ meal }).eq('id', entry.id);
        if (error) return false;
        set((st) => ({
          days: {
            ...st.days,
            [entry.eatenOn]: (st.days[entry.eatenOn] ?? []).map((e) => (e.id === entry.id ? { ...e, meal } : e)),
          },
        }));
        return true;
      },

      remove: async (entry) => {
        const { error, count } = await supabase.from('meal_entries').delete({ count: 'exact' }).eq('id', entry.id);
        if (error || !count) return false;
        set((st) => ({
          days: { ...st.days, [entry.eatenOn]: (st.days[entry.eatenOn] ?? []).filter((e) => e.id !== entry.id) },
        }));
        return true;
      },

      renameShake: async (from, to) => {
        const { error } = await supabase
          .from('meal_entries')
          .update({ name: to })
          .eq('name', from)
          .eq('meal', 'snack')
          .eq('source', 'manual')
          .not('grams', 'is', null);
        if (error) return;
        const rename = (e: MealEntry) => (e.name === from && e.meal === 'snack' && e.source === 'manual' && e.grams ? { ...e, name: to } : e);
        set((st) => ({ days: Object.fromEntries(Object.entries(st.days).map(([day, list]) => [day, list.map(rename)])) }));
      },

      forget: (name) => set((st) => ({ recent: st.recent.filter((r) => r.key !== `m${name.toLowerCase()}`) })),
      setGoal: (goal) => set({ goal, useOwn: false }),
      setOwn: (own) => set({ own, useOwn: true }),
      clear: () => set({ days: {}, recent: [] }),
    }),
    {
      name: 'djym-nutrition',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, days, goal, own, useOwn, recent }) => ({ userId, days, goal, own, useOwn, recent }),
    },
  ),
);

/** Chiffres tapés à la main, s'ils servent d'objectif. */
export const useOwnTargets = (): Totals | null => useNutrition((s) => (s.useOwn ? s.own : null));

/** Entrées d'un jour pour le compte connecté uniquement. */
export function useDayEntries(userId: string | undefined, day: string): MealEntry[] {
  return useNutrition((s) => (userId && s.userId === userId ? (s.days[day] ?? NONE) : NONE));
}

export function useRecentFoods(userId: string | undefined): Recent[] {
  return useNutrition((s) => (userId && s.userId === userId ? s.recent : NO_RECENT));
}

const NONE: MealEntry[] = [];
const NO_RECENT: Recent[] = [];

export { localDay };
