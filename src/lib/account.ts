/**
 * Profil de départ (questions de l'accueil) et consentement aux données de santé.
 *
 * Données de santé (RGPD art. 9) : sexe, année de naissance, taille, poids, mensurations, compléments.
 * La base refuse de les enregistrer tant que health_consent_at est vide, et les efface au retrait
 * du consentement (withdraw_health_consent). Gardé aussi sur l'appareil pour ne pas reposer les
 * questions hors ligne.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { TrainingGoal } from '@/lib/progression';
import { supabase } from '@/lib/supabase';

export type Sex = 'male' | 'female' | 'other';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type Equipment = 'gym' | 'home' | 'bodyweight';

export const SEXES: Sex[] = ['female', 'male', 'other'];
export const EXPERIENCES: Experience[] = ['beginner', 'intermediate', 'advanced'];
export const EQUIPMENTS: Equipment[] = ['gym', 'home', 'bodyweight'];
export const MIN_AGE = 15;

export type Account = {
  onboardedAt: string | null;
  termsAcceptedAt: string | null;
  healthConsentAt: string | null;
  sex: Sex | null;
  birthYear: number | null;
  heightCm: number | null;
  experience: Experience | null;
  trainingGoal: TrainingGoal | null;
  daysPerWeek: number | null;
  equipment: Equipment | null;
  remindersEnabled: boolean;
  /** « HH:MM » */
  reminderTime: string | null;
};

const EMPTY: Account = {
  onboardedAt: null,
  termsAcceptedAt: null,
  healthConsentAt: null,
  sex: null,
  birthYear: null,
  heightCm: null,
  experience: null,
  trainingGoal: null,
  daysPerWeek: null,
  equipment: null,
  remindersEnabled: false,
  reminderTime: null,
};

type Row = {
  onboarded_at: string | null;
  terms_accepted_at: string | null;
  health_consent_at: string | null;
  sex: Sex | null;
  birth_year: number | null;
  height_cm: number | string | null;
  experience: Experience | null;
  training_goal: TrainingGoal | null;
  days_per_week: number | null;
  equipment: Equipment | null;
  reminders_enabled: boolean;
  reminder_time: string | null;
};

const COLUMNS =
  'onboarded_at, terms_accepted_at, health_consent_at, sex, birth_year, height_cm, experience, training_goal, ' +
  'days_per_week, equipment, reminders_enabled, reminder_time';

function fromRow(r: Row): Account {
  return {
    onboardedAt: r.onboarded_at,
    termsAcceptedAt: r.terms_accepted_at,
    healthConsentAt: r.health_consent_at,
    sex: r.sex,
    birthYear: r.birth_year,
    heightCm: r.height_cm === null ? null : Number(r.height_cm),
    experience: r.experience,
    trainingGoal: r.training_goal,
    daysPerWeek: r.days_per_week,
    equipment: r.equipment,
    remindersEnabled: r.reminders_enabled,
    reminderTime: r.reminder_time ? r.reminder_time.slice(0, 5) : null,
  };
}

const COLUMN_OF: Record<keyof Account, string> = {
  onboardedAt: 'onboarded_at',
  termsAcceptedAt: 'terms_accepted_at',
  healthConsentAt: 'health_consent_at',
  sex: 'sex',
  birthYear: 'birth_year',
  heightCm: 'height_cm',
  experience: 'experience',
  trainingGoal: 'training_goal',
  daysPerWeek: 'days_per_week',
  equipment: 'equipment',
  remindersEnabled: 'reminders_enabled',
  reminderTime: 'reminder_time',
};

function timezone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    return null;
  }
}

type State = Account & {
  userId: string | null;
  /** le profil a été lu au moins une fois depuis la base pour ce compte */
  loaded: boolean;
  load: (userId: string) => Promise<void>;
  /** Enregistre des champs. Renvoie false en cas d'échec (réseau, valeur refusée). */
  update: (userId: string, patch: Partial<Account>) => Promise<boolean>;
  /** Retire le consentement : efface mensurations et compléments. */
  withdrawConsent: (userId: string) => Promise<boolean>;
};

export const useAccount = create<State>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      userId: null,
      loaded: false,

      load: async (userId) => {
        if (get().userId !== userId) set({ ...EMPTY, userId, loaded: false });
        const { data, error } = await supabase.from('profiles').select(COLUMNS).eq('id', userId).maybeSingle();
        if (error || !data) return;
        set({ ...fromRow(data as unknown as Row), loaded: true });
      },

      update: async (userId, patch) => {
        const row: Record<string, unknown> = { timezone: timezone() };
        for (const [k, v] of Object.entries(patch)) row[COLUMN_OF[k as keyof Account]] = v;
        const { data, error } = await supabase.from('profiles').update(row).eq('id', userId).select(COLUMNS).single();
        if (error || !data) return false;
        set({ ...fromRow(data as unknown as Row), userId, loaded: true });
        return true;
      },

      withdrawConsent: async (userId) => {
        const { error } = await supabase.rpc('withdraw_health_consent');
        if (error) return false;
        await get().load(userId);
        return true;
      },
    }),
    {
      name: 'djym-account',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => {
        const { load: _l, update: _u, withdrawConsent: _w, ...rest } = s;
        return rest;
      },
    },
  ),
);

/** Profil du compte connecté, ou null si le store appartient à un autre compte. */
export function useUserAccount(userId: string | undefined): (Account & { loaded: boolean }) | null {
  return useAccount((s) => (userId && s.userId === userId ? s : null));
}

export function ageFrom(birthYear: number | null): number | null {
  return birthYear ? new Date().getFullYear() - birthYear : null;
}

/** Majeur à coup sûr : on n'a que l'année de naissance, facultative. Dans le doute, non. */
export function isSurelyAdult(birthYear: number | null | undefined): boolean {
  return !!birthYear && new Date().getFullYear() - birthYear > 18;
}

/**
 * Programme conseillé d'après les réponses : matériel, jours disponibles, expérience et objectif.
 * Renvoie l'id d'un programme du catalogue (src/lib/programs.ts).
 */
export function recommendProgram(a: Pick<Account, 'equipment' | 'daysPerWeek' | 'experience' | 'trainingGoal'>): string {
  if (a.equipment === 'home' || a.equipment === 'bodyweight') return 'home';
  const days = a.daysPerWeek ?? 3;
  if (days <= 3) {
    if (a.trainingGoal === 'strength') return 'strength_5x5';
    return a.experience === 'beginner' || !a.experience ? 'full_body' : 'ppl';
  }
  if (days === 4) return 'upper_lower';
  if (days === 5) return a.experience === 'beginner' ? 'upper_lower' : 'pplul';
  return a.experience === 'beginner' ? 'upper_lower' : 'ppl';
}
