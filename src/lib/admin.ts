import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

/**
 * Connexion à la page /admin, séparée du compte utilisé dans l'app : se connecter ici ne déconnecte
 * pas de djym, et fermer l'onglet déconnecte de l'admin. Les droits sont vérifiés par la base.
 */
let client: SupabaseClient | null = null;
function adminClient() {
  client ??= createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: {
      storageKey: 'djym-admin',
      storage: Platform.OS === 'web' ? window.sessionStorage : undefined,
      persistSession: Platform.OS === 'web',
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}

export type InviteStat = { code: string; week: number; month: number; total: number };

/** Demande un code. La réponse est la même que l'adresse soit la bonne ou non. */
export async function requestAdminCode(email: string) {
  const { error } = await adminClient().functions.invoke('admin-code', { body: { email: email.trim() } });
  return !error;
}

export async function verifyAdminCode(email: string, token: string) {
  const { error } = await adminClient().auth.verifyOtp({ email: email.trim(), token, type: 'email' });
  return error;
}

export async function hasAdminSession() {
  const { data } = await adminClient().auth.getSession();
  return !!data.session;
}

export type Period = 'week' | 'month' | 'total';
export type Metric = 'signups' | 'active' | 'workouts' | 'clicks' | 'ai';
export type Numbers = Record<Metric, number>;
/** Un jour ou un mois du graphique ; start est un jour, « 2026-12-24 ». */
export type Point = Numbers & { start: string };
export type Share = { key: string | null; count: number };

/** Réponse de admin_dashboard : des totaux, jamais un nom ni un email. */
export type Dashboard = {
  accounts: number;
  windows: Record<Period, { now: Numbers; before: Numbers | null; weekdays: number[] }>;
  days: Point[];
  months: Point[];
  funnel: { accounts: number; onboarded: number; first: number; third: number };
  recent: { kind: 'signup' | 'onboarded' | 'first' | 'feedback'; at: string }[];
  feedback: {
    average: number | null;
    /** nombre d'avis à 1, 2, 3, 4 et 5 étoiles */
    ratings: number[];
    messages: { rating: number | null; message: string | null; workouts: number; at: string }[];
  };
  people: Partial<Record<'provider' | 'language' | 'equipment' | 'experience', Share[]>>;
};

export type AdminStats = Dashboard & { invites: InviteStat[]; loadedAt: number };

export async function fetchAdminStats(): Promise<AdminStats | 'forbidden' | 'error'> {
  const [invites, dashboard] = await Promise.all([adminClient().rpc('admin_invite_stats'), adminClient().rpc('admin_dashboard')]);
  const error = invites.error ?? dashboard.error;
  if (error) return error.code === '42501' ? 'forbidden' : 'error';
  return { ...(dashboard.data as Dashboard), invites: invites.data as InviteStat[], loadedAt: Date.now() };
}

export const adminSignOut = () => adminClient().auth.signOut({ scope: 'local' });
