/**
 * Partie nutrition des rapports : repas, compléments et mensurations de la période.
 * Données de santé : lues dans la base avec les règles RLS (seulement les siennes), calculées sur l'appareil.
 */
import { MEASURE_FIELDS, type Measurement, type MeasureField } from '@/lib/body';
import { sum, ZERO, type Meal, type Targets, type Totals } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';
import type { SupplementKind } from '@/lib/supplements';

export type FoodLine = Totals & { day: string; meal: Meal; name: string };
export type Intake = { id: string; kind: SupplementKind; name: string | null; since: string; days: string[] };

const PAGE = 1000;
const n = (v: number | string | null) => Number(v ?? 0) || 0;

/** Tout ce qui a été mangé entre deux jours compris (AAAA-MM-JJ). null si hors ligne. */
export async function fetchFood(from: string, to: string): Promise<FoodLine[] | null> {
  const all: FoodLine[] = [];
  for (let at = 0; ; at += PAGE) {
    const { data, error } = await supabase
      .from('meal_entries')
      .select('eaten_on, meal, name, kcal, protein, carbs, fat')
      .gte('eaten_on', from)
      .lte('eaten_on', to)
      .order('eaten_on')
      .order('id')
      .range(at, at + PAGE - 1);
    if (error || !data) return null;
    for (const r of data)
      all.push({ day: r.eaten_on, meal: r.meal as Meal, name: r.name, kcal: n(r.kcal), protein: n(r.protein), carbs: n(r.carbs), fat: n(r.fat) });
    if (data.length < PAGE) return all;
  }
}

/** Compléments et jours où ils ont été cochés. null si hors ligne. */
export async function fetchIntakes(from: string, to: string): Promise<Intake[] | null> {
  const [list, logs] = await Promise.all([
    supabase.from('supplements').select('id, kind, name, created_at').order('position').order('created_at'),
    supabase.from('supplement_logs').select('supplement_id, taken_on').gte('taken_on', from).lte('taken_on', to),
  ]);
  if (list.error || logs.error) return null;
  return list.data.map((s) => ({
    id: s.id,
    kind: s.kind as SupplementKind,
    name: s.name,
    since: String(s.created_at ?? from).slice(0, 10),
    days: logs.data.filter((l) => l.supplement_id === s.id).map((l) => l.taken_on as string),
  }));
}

/** Premier jour noté dans le journal, pour savoir jusqu'où remonter. */
export async function fetchFirstFoodDay(): Promise<string | null> {
  const { data } = await supabase.from('meal_entries').select('eaten_on').order('eaten_on').limit(1).maybeSingle();
  return (data?.eaten_on as string | undefined) ?? null;
}

export type FoodReport = {
  /** une valeur par jour de la période, null si rien n'a été noté */
  days: { day: string; totals: Totals | null }[];
  logged: number;
  /** moyenne par jour noté ; aujourd'hui n'est compté que s'il n'y a rien d'autre */
  average: Totals;
  /** aujourd'hui a été laissé de côté : la journée n'est pas finie */
  skippedToday: boolean;
  counted: number;
  inRange: number;
  enoughProtein: number;
  /** calories moyennes les jours avec et sans séance, si les deux existent */
  training: number | null;
  rest: number | null;
  meals: { meal: Meal; kcal: number }[];
  top: { name: string; count: number }[];
};

/** À 90 % de l'objectif de protéines, la journée est réussie. */
const PROTEIN_OK = 0.9;

export function foodReport(lines: FoodLine[], days: string[], today: string, trained: ReadonlySet<string>, target: Targets | null): FoodReport {
  const byDay = new Map<string, FoodLine[]>();
  for (const l of lines) byDay.set(l.day, [...(byDay.get(l.day) ?? []), l]);
  const list = days.map((day) => ({ day, totals: byDay.has(day) ? sum(byDay.get(day)!) : null }));
  const logged = list.flatMap((d) => (d.totals ? [{ day: d.day, totals: d.totals }] : []));
  const past = logged.filter((d) => d.day !== today);
  const counted = past.length ? past : logged;
  const mean = (l: { totals: Totals }[]): Totals => {
    if (!l.length) return ZERO;
    const s = sum(l.map((d) => d.totals));
    return { kcal: s.kcal / l.length, protein: s.protein / l.length, carbs: s.carbs / l.length, fat: s.fat / l.length };
  };
  const on = counted.filter((d) => trained.has(d.day));
  const off = counted.filter((d) => !trained.has(d.day));
  const both = on.length > 0 && off.length > 0;
  const kept = new Set(counted.map((d) => d.day));
  const inside = lines.filter((l) => kept.has(l.day));
  const meals = (['breakfast', 'lunch', 'dinner', 'snack'] as const).map((meal) => ({
    meal,
    kcal: counted.length ? sum(inside.filter((l) => l.meal === meal)).kcal / counted.length : 0,
  }));
  const names = new Map<string, { name: string; days: Set<string> }>();
  for (const l of lines) {
    if (!byDay.has(l.day) || !days.includes(l.day)) continue;
    const key = l.name.trim().toLowerCase();
    const e = names.get(key) ?? { name: l.name.trim(), days: new Set<string>() };
    e.days.add(l.day);
    names.set(key, e);
  }
  return {
    days: list,
    logged: logged.length,
    average: mean(counted),
    skippedToday: past.length > 0 && past.length < logged.length,
    counted: counted.length,
    inRange: target ? counted.filter((d) => Math.round(d.totals.kcal) >= target.low && Math.round(d.totals.kcal) <= target.high).length : 0,
    enoughProtein: target ? counted.filter((d) => d.totals.protein >= target.protein * PROTEIN_OK).length : 0,
    training: both ? mean(on).kcal : null,
    rest: both ? mean(off).kcal : null,
    meals,
    top: [...names.values()]
      .map((e) => ({ name: e.name, count: e.days.size }))
      .filter((e) => e.count > 1)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 5),
  };
}

export type BodyChange = { field: MeasureField; value: number; day: string; change: number | null; since: string | null };

/**
 * Dernière mesure de la période pour chaque champ, comparée à la dernière d'avant la période
 * (ou, à défaut, à la première de la période). `list` : la plus récente d'abord.
 */
export function bodyChanges(list: Measurement[], from: string, to: string): BodyChange[] {
  return MEASURE_FIELDS.flatMap((field) => {
    const known = list.filter((m) => m[field] !== null);
    const inside = known.filter((m) => m.measured_on >= from && m.measured_on <= to);
    if (!inside.length) return [];
    const last = inside[0];
    const base = known.find((m) => m.measured_on < from) ?? (inside.length > 1 ? inside[inside.length - 1] : null);
    return [
      {
        field,
        value: last[field] as number,
        day: last.measured_on,
        change: base ? (last[field] as number) - (base[field] as number) : null,
        since: base?.measured_on ?? null,
      },
    ];
  });
}
