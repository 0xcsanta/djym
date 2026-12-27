/**
 * Chaque page de l'app est un fichier téléchargé à la première ouverture. À chaque mise en ligne, ces fichiers
 * changent de nom et les anciens disparaissent : une app restée ouverte demande alors un fichier qui n'existe plus.
 * Recharger suffit pour repartir sur la nouvelle version.
 */
const KEY = 'djym-reloaded-at';
/** pas deux rechargements automatiques de suite : sans réseau, ça tournerait en boucle */
const PAUSE_MS = 30_000;

export function isMissingFile(error: unknown): boolean {
  const e = error as { name?: string; message?: string } | null;
  return e?.name === 'AsyncRequireError' || /loading module .+ failed|dynamically imported module|importing a module script failed/i.test(e?.message ?? '');
}

export function mayReload(last: string | null, now: number): boolean {
  const at = Number(last);
  return !last || !Number.isFinite(at) || now - at > PAUSE_MS || at > now;
}

/** Recharge la page, sauf si c'est déjà arrivé il y a moins de 30 s (faux dans ce cas). */
export function reloadOnce(): boolean {
  try {
    if (!mayReload(sessionStorage.getItem(KEY), Date.now())) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false; // sans mémoire, impossible d'éviter la boucle
  }
  window.location.reload();
  return true;
}

/** Recharge la page si l'erreur vient d'un fichier disparu. Faux : il faut montrer l'écran d'erreur. */
export function reloadIfMissing(error: unknown): boolean {
  return typeof window !== 'undefined' && isMissingFile(error) && reloadOnce();
}
