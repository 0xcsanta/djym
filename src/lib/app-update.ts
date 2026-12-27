/**
 * Mise à jour automatique de l'app installée (web). À chaque mise en ligne, le service worker (workbox-config.js)
 * télécharge la nouvelle version en arrière-plan. Ici, on lui demande de vérifier au retour dans l'app, car un iPhone
 * la laisse ouverte des jours sans la relancer, puis on recharge la page à un moment où rien ne peut être perdu.
 */
import { Platform } from 'react-native';

import { BASE_URL } from '@/constants/base-url';
import { reloadOnce } from '@/lib/crash';

/** Ailleurs, on peut être au milieu d'une saisie : questions de départ, code reçu par email, routine à enregistrer… */
const PLACES = ['/train', '/nutrition', '/progress'];
/** app laissée ouverte à l'écran (ordinateur) */
const EVERY_MS = 30 * 60_000;

export type Moment = {
  path: string;
  /** séance en cours */
  training: boolean;
  /** panneau ouvert ou champ en cours de saisie */
  busy: boolean;
  /** l'écran a été touché depuis l'ouverture ou le dernier retour dans l'app */
  touched: boolean;
  hidden: boolean;
};

/** Vrai si recharger maintenant ne fait rien perdre et ne coupe personne. */
export function mayUpdate(m: Moment): boolean {
  return PLACES.includes(m.path) && !m.training && !m.busy && (m.hidden || !m.touched);
}

/** À lancer une fois au démarrage. `training` : une séance est-elle en cours ? Renvoie de quoi tout arrêter. */
export function watchForUpdates(training: () => boolean): () => void {
  if (Platform.OS !== 'web' || !('serviceWorker' in navigator)) return () => {};
  const sw = navigator.serviceWorker;
  // toute première visite : le service worker s'installe, ce n'est pas une nouvelle version
  let installed = !!sw.controller;
  let ready = false;
  let touched = false;

  const apply = () => {
    if (!ready) return;
    const field = document.activeElement;
    const moment: Moment = {
      path: window.location.pathname.slice(BASE_URL.length),
      training: training(),
      busy: !!document.querySelector('[aria-modal="true"]') || field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement,
      touched,
      hidden: document.visibilityState === 'hidden',
    };
    if (mayUpdate(moment)) reloadOnce();
  };
  const check = () => {
    // en pleine séance, l'ancienne version doit garder tous ses fichiers
    if (document.visibilityState !== 'visible' || training()) return;
    // sans réseau, la vérification échoue : on réessaiera au prochain retour
    void sw.getRegistration().then((reg) => reg?.update()).catch(() => {});
  };
  const onChange = () => {
    if (installed) ready = true;
    installed = true;
    apply();
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') touched = false;
    apply();
    check();
  };
  const onTouch = () => {
    touched = true;
  };

  sw.addEventListener('controllerchange', onChange);
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('pointerdown', onTouch, true);
  document.addEventListener('keydown', onTouch, true);
  const timer = setInterval(check, EVERY_MS);
  check();
  return () => {
    sw.removeEventListener('controllerchange', onChange);
    document.removeEventListener('visibilitychange', onVisible);
    document.removeEventListener('pointerdown', onTouch, true);
    document.removeEventListener('keydown', onTouch, true);
    clearInterval(timer);
  };
}
