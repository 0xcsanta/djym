/** Notification du lundi matin pour le bilan de la semaine. Réglage gardé dans le profil : il suit la personne, pas l'appareil. */
import { useAccount } from '@/lib/account';
import { currentSubscription, disablePush, enablePush } from '@/lib/push';
import { supabase } from '@/lib/supabase';

/** Demandée, et ce navigateur peut la recevoir ? null si on ne peut pas savoir (réseau). */
export async function fetchWeeklyPush(userId: string): Promise<boolean | null> {
  const { data, error } = await supabase.from('profiles').select('report_push').eq('id', userId).maybeSingle();
  if (error || !data) return null;
  return data.report_push && !!(await currentSubscription().catch(() => null));
}

export async function setWeeklyPush(userId: string, on: boolean): Promise<'ok' | 'denied' | 'error'> {
  if (on) {
    const res = await enablePush();
    if (res !== 'ok') return res;
  }
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { error } = await supabase.from('profiles').update({ report_push: on, timezone }).eq('id', userId);
  if (error) return 'error';
  // l'abonnement sert aussi au rappel des compléments
  if (!on && !useAccount.getState().remindersEnabled) await disablePush();
  return 'ok';
}
