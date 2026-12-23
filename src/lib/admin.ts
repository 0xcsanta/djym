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

export async function fetchInviteStats(): Promise<InviteStat[] | 'forbidden' | 'error'> {
  const { data, error } = await adminClient().rpc('admin_invite_stats');
  if (error) return error.code === '42501' ? 'forbidden' : 'error';
  return data as InviteStat[];
}

export const adminSignOut = () => adminClient().auth.signOut({ scope: 'local' });
