import INVITES from '@/constants/invites.json';
import { shareLink } from '@/lib/share-text';

/**
 * Partage djym avec une phrase tirée au sort. Les messageries lisent l'aperçu dans la page du lien :
 * chaque phrase a donc sa propre adresse (/i/fr-1…), créée par tools/share/invites.mjs.
 */
export function shareInvite(lang: 'fr' | 'en') {
  const pick = 1 + Math.floor(Math.random() * INVITES[lang].phrases.length);
  return shareLink(`https://djym.app/i/${lang}-${pick}`);
}
