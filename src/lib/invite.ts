import INVITES from '@/constants/invites.json';
import { shareLink } from '@/lib/share-text';
import { supabase } from '@/lib/supabase';

/**
 * Partage djym avec une phrase tirée au sort. Les messageries lisent l'aperçu dans la page du lien :
 * chaque phrase a donc sa propre adresse (/i/fr-1…), créée par tools/share/invites.mjs.
 * Les clics sont comptés par numéro : ajouter les nouvelles phrases à la fin, sans changer l'ordre.
 */
export function shareInvite(lang: 'fr' | 'en') {
  const pick = 1 + Math.floor(Math.random() * INVITES[lang].phrases.length);
  return shareLink(`https://djym.app/i/${lang}-${pick}`);
}

/**
 * L'app vient d'être ouverte par un lien d'invitation (repéré par public/boot.js) : ajoute un clic à sa phrase.
 * On attend que la page soit vraiment à l'écran, pour ne pas compter les messageries qui préparent l'aperçu.
 */
export function countInviteOpen() {
  if (typeof document === 'undefined') return;
  const w = window as Window & { djymInvite?: string };
  const code = w.djymInvite;
  if (!code) return;
  delete w.djymInvite;
  let counted = false;
  const count = () => {
    if (counted || document.visibilityState !== 'visible') return;
    counted = true;
    document.removeEventListener('visibilitychange', count);
    void supabase.rpc('count_invite', { p_code: code }).then(() => undefined);
  };
  document.addEventListener('visibilitychange', count);
  setTimeout(count, 1000);
}
