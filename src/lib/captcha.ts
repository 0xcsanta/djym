/**
 * Anti-robots à l'inscription et à la connexion (Cloudflare Turnstile, gratuit et sans énigme dans la plupart des cas).
 * Éteint tant que EXPO_PUBLIC_TURNSTILE_SITE_KEY n'est pas renseignée. Cette clé est publique ; la clé secrète
 * n'est que dans Supabase (Authentication, Attack Protection), qui vérifie chaque réponse.
 */
import { Platform } from 'react-native';

import { usePrefs } from '@/lib/prefs';

type Options = {
  sitekey: string;
  theme: 'auto' | 'light' | 'dark';
  appearance: 'interaction-only';
  callback: (token: string) => void;
  'error-callback': () => boolean;
};
type Turnstile = { render: (el: HTMLElement, options: Options) => string; remove: (id: string) => void };

const SITE_KEY = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** le temps de cocher la case, si elle est demandée */
const MAX_MS = 90_000;

export const captchaOn = !!SITE_KEY && Platform.OS === 'web';

const api = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
let loading: Promise<Turnstile> | null = null;

function load(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const t = api();
      if (t) resolve(t);
      else reject(new Error('turnstile'));
    };
    script.onerror = () => reject(new Error('turnstile'));
    document.head.appendChild(script);
  }).catch((e) => {
    loading = null; // réseau coupé : on réessaiera
    throw e;
  });
  return loading;
}

function ask(turnstile: Turnstile, sitekey: string): Promise<string> {
  const box = document.createElement('div');
  // vide la plupart du temps ; si Cloudflare a un doute, une case à cocher apparaît en bas de l'écran
  // (300 px : sa largeur, sinon elle est coupée)
  Object.assign(box.style, { position: 'fixed', left: '50%', bottom: '24px', width: '300px', marginLeft: '-150px', zIndex: '9999' });
  document.body.appendChild(box);
  let id: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<string>((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('turnstile')), MAX_MS);
    id = turnstile.render(box, {
      sitekey,
      theme: usePrefs.getState().themeMode ?? 'auto',
      appearance: 'interaction-only',
      callback: resolve,
      'error-callback': () => {
        reject(new Error('turnstile'));
        return true;
      },
    });
  }).finally(() => {
    clearTimeout(timer);
    if (id) turnstile.remove(id);
    box.remove();
  });
}

/** Une réponse neuve à chaque demande : elle ne sert qu'une fois. Undefined si éteint ou en échec (Supabase refusera). */
export async function captchaToken(): Promise<string | undefined> {
  if (!SITE_KEY || !captchaOn) return undefined;
  try {
    return await ask(await load(), SITE_KEY);
  } catch {
    return undefined;
  }
}
