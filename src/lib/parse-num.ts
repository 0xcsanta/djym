import i18n from '@/i18n';

/** Chiffre saisi au clavier (« 12,5 » accepté). NaN si vide ou invalide. */
export const parseNum = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));

/** Un chiffre après la virgule au plus, avec la virgule en français : « 1,5 ». Relisible par parseNum. */
export function showNum(n: number): string {
  const s = String(Math.round(n * 10) / 10);
  return i18n.language?.startsWith('fr') ? s.replace('.', ',') : s;
}
