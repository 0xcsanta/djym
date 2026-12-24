/**
 * Installer djym sur l'écran d'accueil d'un iPhone ou d'un iPad.
 * iOS décide au moment de l'installation si l'app passe derrière l'heure. Depuis Safari, il suit notre réglage ;
 * depuis Qwant, non : tout est décalé vers le bas et la barre d'onglets est coupée. L'app installée
 * ne peut pas savoir d'où elle vient, alors on envoie vers Safari avant.
 */
const SITE = 'djym.app/app/';

/** Autres navigateurs et pages ouvertes dans une app, même quand ils se présentent aussi comme Safari. */
const OTHERS =
  /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|OPX\/|Qwant|Ddg\/|DuckDuckGo|Ecosia|YaBrowser|Brave|GSA\/|FBAN|FBAV|Instagram|Snapchat|musical_ly|BytedanceWebview|LinkedInApp|Line\//i;

export function isIosOutsideSafari(ua: string, touchPoints = 0): boolean {
  // l'iPad se présente comme un Mac, mais avec un écran tactile
  const ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && touchPoints > 1);
  // Safari écrit toujours « Version/… Safari/… »
  return ios && (OTHERS.test(ua) || !/Version\/[\d.]+.*Safari\//.test(ua));
}

/** Vrai dans un navigateur d'iPhone autre que Safari, jamais dans l'app déjà installée. */
export function shouldOpenSafari(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.userAgent) return false;
  const nav = navigator as Navigator & { standalone?: boolean; brave?: unknown };
  if (nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches) return false;
  return isIosOutsideSafari(nav.userAgent + (nav.brave ? ' Brave' : ''), nav.maxTouchPoints);
}

/** Copie le lien, puis ouvre Safari. Cette adresse n'est pas documentée par Apple : si rien ne s'ouvre, il reste le lien copié. */
export function openInSafari() {
  void navigator.clipboard?.writeText(`https://${SITE}`).catch(() => {});
  window.location.href = `x-safari-https://${SITE}`;
}
