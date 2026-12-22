/** Chiffre saisi au clavier (« 12,5 » accepté). NaN si vide ou invalide. */
export const parseNum = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
