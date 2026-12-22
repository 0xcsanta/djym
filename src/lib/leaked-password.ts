/**
 * Vérifie si un mot de passe figure déjà dans une fuite connue (base publique Have I Been Pwned).
 * Le mot de passe ne sort jamais du téléphone : on calcule son empreinte SHA-1 et on n'envoie que
 * les 5 premiers caractères de cette empreinte. Le service renvoie toutes les fins possibles,
 * et la comparaison se fait ici.
 */
import * as Crypto from 'expo-crypto';

const TIMEOUT_MS = 4000;

/** `true` seulement si on est sûr que le mot de passe a fuité. Sans réseau, on laisse passer. */
export async function isLeakedPassword(password: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const hash = (await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA1, password)).toUpperCase();
    const response = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (!response.ok) return false;
    const suffix = hash.slice(5);
    return (await response.text()).split('\n').some((line) => {
      const [end, count] = line.trim().split(':');
      return end === suffix && Number(count) > 0;
    });
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
