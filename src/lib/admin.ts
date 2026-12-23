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

/** Inscriptions par semaine, de la plus ancienne à celle en cours. */
export type Signups = { total: number; weeks: { week: string; signups: number }[] };

export type AdminStats = { invites: InviteStat[]; signups: Signups };

export async function fetchAdminStats(): Promise<AdminStats | 'forbidden' | 'error'> {
  const [invites, signups] = await Promise.all([adminClient().rpc('admin_invite_stats'), adminClient().rpc('admin_signups')]);
  const error = invites.error ?? signups.error;
  if (error) return error.code === '42501' ? 'forbidden' : 'error';
  return { invites: invites.data as InviteStat[], signups: signups.data as Signups };
}

export const adminSignOut = () => adminClient().auth.signOut({ scope: 'local' });
