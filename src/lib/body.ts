/** Poids et mensurations (table body_measurements, lecture limitée à ses lignes par RLS). */
import { useBodyCache } from '@/lib/body-cache';
import { supabase } from '@/lib/supabase';

export type Measurement = {
  id: string;
  measured_on: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
  notes: string | null;
};

export const MEASURE_FIELDS = ['weight_kg', 'body_fat_pct', 'waist_cm', 'chest_cm', 'arm_cm', 'thigh_cm'] as const;
export type MeasureField = (typeof MEASURE_FIELDS)[number];

const COLUMNS = 'id, measured_on, weight_kg, body_fat_pct, waist_cm, chest_cm, arm_cm, thigh_cm, notes';
const num = (v: number | string | null) => (v === null ? null : Number(v));

function normalize(m: Measurement): Measurement {
  const out = { ...m };
  for (const f of MEASURE_FIELDS) out[f] = num(m[f]);
  return out;
}

/** Toutes les mesures, la plus récente d'abord. Avec `userId`, elles sont aussi gardées sur l'appareil. */
export async function fetchMeasurements(userId?: string): Promise<Measurement[] | null> {
  const all: Measurement[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('body_measurements')
      .select(COLUMNS)
      .order('measured_on', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, from + 999);
    if (error || !data) return null;
    all.push(...(data as Measurement[]).map(normalize));
    if (data.length < 1000) break;
  }
  if (userId) useBodyCache.getState().saveItems(userId, all);
  return all;
}

export async function addMeasurement(
  userId: string,
  m: Omit<Measurement, 'id'>,
): Promise<Measurement | null> {
  const { data, error } = await supabase
    .from('body_measurements')
    .insert({ ...m, user_id: userId })
    .select(COLUMNS)
    .single();
  if (error || !data) return null;
  return normalize(data as Measurement);
}

export async function deleteMeasurement(id: string): Promise<boolean> {
  const { error } = await supabase.from('body_measurements').delete().eq('id', id);
  return !error;
}

/** Dernier poids noté (kg), ou null s'il n'y en a pas. Sans réseau : le dernier connu sur l'appareil. */
export async function fetchLatestWeight(userId: string | undefined): Promise<number | null> {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('body_measurements')
    .select('weight_kg')
    .not('weight_kg', 'is', null)
    .order('measured_on', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const cache = useBodyCache.getState();
  if (error) return (cache.userId === userId && cache.weight) || null;
  const weight = num((data?.weight_kg ?? null) as number | string | null);
  cache.saveWeight(userId, weight);
  return weight;
}
