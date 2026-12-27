/**
 * Compléments alimentaires : catalogue avec repères de dose, liste de l'utilisateur et cases du jour.
 *
 * Les doses sont des repères généraux tirés des avis publics de l'EFSA (Autorité européenne de
 * sécurité des aliments) et de l'ANSES, adaptés au poids, au sexe et à l'âge quand c'est pertinent.
 * Ce n'est jamais un avis médical : l'app le rappelle à chaque fois.
 * Données de santé : enregistrées seulement avec le consentement (vérifié par la base).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useToday } from '@/hooks/use-today';
import type { Sex } from '@/lib/account';
import { localDay, shiftDay } from '@/lib/day';
import { useNutrition } from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';
import { supabase } from '@/lib/supabase';

export const MAX_SUPPLEMENTS = 20;

export type TimeOfDay = 'morning' | 'noon' | 'evening' | 'pre' | 'post' | 'bedtime';
export const TIMES_OF_DAY: TimeOfDay[] = ['morning', 'noon', 'evening', 'pre', 'post', 'bedtime'];

export type SupplementKind = 'creatine' | 'whey' | 'vitamin_d' | 'omega_3' | 'magnesium' | 'caffeine' | 'custom';

/** Infos utiles au calcul d'un repère de dose. */
export type DoseContext = { weightKg: number | null; sex: Sex | null; age: number | null };

/** Repère de dose. `key` et `params` sont traduits par l'app (supplements.doses.*). */
export type DoseHint = { key: string; params?: Record<string, string | number>; source: string };

type CatalogItem = {
  kind: Exclude<SupplementKind, 'custom'>;
  icon: 'flash-outline' | 'nutrition-outline' | 'sunny-outline' | 'fish-outline' | 'leaf-outline' | 'cafe-outline';
  time: TimeOfDay;
  dose: (c: DoseContext) => DoseHint;
};

export const CATALOG: CatalogItem[] = [
  {
    kind: 'creatine',
    icon: 'flash-outline',
    time: 'post',
    // EFSA : 3 g par jour pour l'allégation « performance lors d'exercices courts et intenses »
    dose: () => ({ key: 'creatine', params: { g: 3 }, source: 'EFSA' }),
  },
  {
    kind: 'whey',
    icon: 'nutrition-outline',
    time: 'post',
    // ANSES : 0,83 g/kg/j pour l'adulte ; sportifs de force : 1,6 g/kg/j repère courant (ISSN)
    dose: ({ weightKg }): DoseHint =>
      weightKg
        ? { key: 'wheyWeight', params: { g: 25, total: Math.round(weightKg * 1.6) }, source: 'ANSES, ISSN' }
        : { key: 'whey', params: { g: 25 }, source: 'ANSES, ISSN' },
  },
  {
    kind: 'vitamin_d',
    icon: 'sunny-outline',
    time: 'noon',
    // EFSA et ANSES : apport satisfaisant 15 µg/j ; limite de sécurité 100 µg/j
    dose: () => ({ key: 'vitaminD', params: { ug: 15, iu: 600, max: 100 }, source: 'EFSA, ANSES' }),
  },
  {
    kind: 'omega_3',
    icon: 'fish-outline',
    time: 'noon',
    // EFSA : 250 mg/j d'EPA + DHA
    dose: () => ({ key: 'omega3', params: { mg: 250 }, source: 'EFSA' }),
  },
  {
    kind: 'magnesium',
    icon: 'leaf-outline',
    time: 'bedtime',
    // ANSES : 420 mg/j (hommes), 360 mg/j (femmes), alimentation comprise ; EFSA : 250 mg/j max en complément
    dose: ({ sex }) => ({
      key: sex ? 'magnesiumSex' : 'magnesium',
      params: { total: sex === 'female' ? 360 : 420, max: 250 },
      source: 'ANSES, EFSA',
    }),
  },
  {
    kind: 'caffeine',
    icon: 'cafe-outline',
    time: 'pre',
    // EFSA : jusqu'à 3 mg/kg et 200 mg par prise, 400 mg par jour (adulte) ; déconseillée aux mineurs
    dose: ({ weightKg, age }): DoseHint =>
      age !== null && age < 18
        ? { key: 'caffeineMinor', source: 'EFSA' }
        : weightKg
          ? { key: 'caffeineWeight', params: { mg: Math.min(200, Math.round((weightKg * 3) / 10) * 10), day: 400 }, source: 'EFSA' }
          : { key: 'caffeine', params: { mg: 200, day: 400 }, source: 'EFSA' },
  },
];

export const catalogItem = (kind: string) => CATALOG.find((c) => c.kind === kind);

export type Supplement = {
  id: string;
  kind: SupplementKind;
  /** nom libre (complément perso) */
  name: string | null;
  dose: string | null;
  timeOfDay: TimeOfDay;
  position: number;
  /** par prise ; null : ne compte pas dans les repas */
  protein: number | null;
  kcal: number | null;
};

/** Compléments qui peuvent nourrir : whey, et ceux ajoutés à la main (gainer, caséine…). */
export const canFeed = (kind: SupplementKind) => kind === 'whey' || kind === 'custom';

/** Ce qu'apporte une dose de whey en grammes : une poudre courante contient 80 % de protéines et 400 kcal pour 100 g. */
export function wheyValues(dose: string | null): { protein: number; kcal: number } | null {
  const m = /^\s*(\d{1,3}(?:[.,]\d)?)\s*g/i.exec(dose ?? '');
  const g = m ? parseNum(m[1]) : NaN;
  return g >= 5 && g <= 200 ? { protein: Math.round(g * 8) / 10, kcal: Math.round(g * 4) } : null;
}

export { localDay };

const COLUMNS = 'id, kind, name, dose, time_of_day, position, protein, kcal';
const num = (v: number | string | null) => (v === null ? null : Number(v));

type Row = { id: string; kind: SupplementKind; name: string | null; dose: string | null; time_of_day: TimeOfDay; position: number; protein: number | string | null; kcal: number | string | null };
const fromRow = (r: Row): Supplement => ({
  id: r.id,
  kind: r.kind,
  name: r.name,
  dose: r.dose,
  timeOfDay: r.time_of_day,
  position: r.position,
  protein: num(r.protein),
  kcal: num(r.kcal),
});

/** Un complément qui nourrit, coché, ajoute sa ligne au journal : la base l'écrit (migration whey_and_meal_text), on la relit. */
function refreshMeals(userId: string | null) {
  if (userId) void useNutrition.getState().load(userId, localDay());
}

type Result = { ok: true } | { ok: false; error: 'limit' | 'consent' | 'offline' };

function errorOf(message: string | undefined): 'limit' | 'consent' | 'offline' {
  if (message?.includes('supplement_limit_reached')) return 'limit';
  if (message?.includes('row-level security')) return 'consent';
  return 'offline';
}

type State = {
  userId: string | null;
  list: Supplement[];
  /** id des compléments cochés, par jour (on garde les 7 derniers jours) */
  taken: Record<string, string[]>;
  load: (userId: string) => Promise<void>;
  add: (userId: string, s: Omit<Supplement, 'id' | 'position'>) => Promise<Result>;
  edit: (id: string, patch: Partial<Pick<Supplement, 'name' | 'dose' | 'timeOfDay' | 'protein' | 'kcal'>>) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  /** Coche ou décoche pour aujourd'hui. Affiché tout de suite, annulé si la base refuse. */
  toggle: (userId: string, id: string) => Promise<boolean>;
  clear: () => void;
};

export const useSupplements = create<State>()(
  persist(
    (set, get) => ({
      userId: null,
      list: [],
      taken: {},

      load: async (userId) => {
        if (get().userId !== userId) set({ userId, list: [], taken: {} });
        const since = shiftDay(localDay(), -6);
        const [list, logs] = await Promise.all([
          supabase.from('supplements').select(COLUMNS).order('position').order('created_at'),
          supabase.from('supplement_logs').select('supplement_id, taken_on').gte('taken_on', since),
        ]);
        if (list.error || logs.error) return;
        const taken: Record<string, string[]> = {};
        for (const l of logs.data as { supplement_id: string; taken_on: string }[])
          (taken[l.taken_on] ??= []).push(l.supplement_id);
        set({ list: (list.data as Row[]).map(fromRow), taken });
      },

      add: async (userId, s) => {
        if (get().list.length >= MAX_SUPPLEMENTS) return { ok: false, error: 'limit' };
        const position = Math.max(-1, ...get().list.map((x) => x.position)) + 1;
        const { data, error } = await supabase
          .from('supplements')
          .insert({ kind: s.kind, name: s.name, dose: s.dose, time_of_day: s.timeOfDay, position, protein: s.protein, kcal: s.kcal })
          .select(COLUMNS)
          .single();
        if (error || !data) return { ok: false, error: errorOf(error?.message) };
        set((st) => ({ userId, list: [...st.list, fromRow(data as Row)] }));
        return { ok: true };
      },

      edit: async (id, patch) => {
        const row: Record<string, unknown> = {};
        if (patch.name !== undefined) row.name = patch.name;
        if (patch.dose !== undefined) row.dose = patch.dose;
        if (patch.timeOfDay !== undefined) row.time_of_day = patch.timeOfDay;
        if (patch.protein !== undefined) row.protein = patch.protein;
        if (patch.kcal !== undefined) row.kcal = patch.kcal;
        const { error } = await supabase.from('supplements').update(row).eq('id', id);
        if (error) return false;
        set((st) => ({ list: st.list.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
        if (get().taken[localDay()]?.includes(id)) refreshMeals(get().userId);
        return true;
      },

      remove: async (id) => {
        const { error } = await supabase.from('supplements').delete().eq('id', id);
        if (error) return false;
        set((st) => ({ list: st.list.filter((x) => x.id !== id) }));
        return true;
      },

      toggle: async (userId, id) => {
        const day = localDay();
        const was = get().taken[day]?.includes(id) ?? false;
        const apply = (on: boolean) =>
          set((st) => {
            const cur = st.taken[day] ?? [];
            return { taken: { ...st.taken, [day]: on ? [...cur.filter((x) => x !== id), id] : cur.filter((x) => x !== id) } };
          });
        apply(!was);
        const { error } = was
          ? await supabase.from('supplement_logs').delete().eq('supplement_id', id).eq('taken_on', day)
          : await supabase
              .from('supplement_logs')
              .upsert({ supplement_id: id, taken_on: day, user_id: userId }, { onConflict: 'supplement_id,taken_on', ignoreDuplicates: true });
        if (error) {
          apply(was);
          return false;
        }
        const item = get().list.find((x) => x.id === id);
        if (item?.protein || item?.kcal) refreshMeals(userId);
        return true;
      },

      clear: () => set({ list: [], taken: {} }),
    }),
    {
      name: 'djym-supplements',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, list, taken }) => ({ userId, list, taken }),
    },
  ),
);

/** Compléments du compte connecté uniquement. */
export function useUserSupplements(userId: string | undefined) {
  const list = useSupplements((s) => (userId && s.userId === userId ? s.list : NONE));
  const day = useToday();
  const today = useSupplements((s) => (userId && s.userId === userId ? (s.taken[day] ?? NO_IDS) : NO_IDS));
  return { list, today };
}
const NONE: Supplement[] = [];
const NO_IDS: string[] = [];
