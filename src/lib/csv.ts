/** Écriture d'un fichier CSV qui s'ouvre proprement dans un tableur. */
export type Cell = string | number | null | undefined;

/**
 * En français, Excel et Numbers attendent « ; » entre les colonnes et la virgule dans les nombres. Ailleurs, « , » et le point.
 * Un texte qui commence par = + - @ serait lu comme une formule : une apostrophe devant le garde en texte.
 */
export function toCsv(rows: Cell[][], lang: string): string {
  const fr = lang.startsWith('fr');
  const cell = (v: Cell) => {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return fr ? String(v).replace('.', ',') : String(v);
    const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[",;\t\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(fr ? ';' : ',')).join('\n');
}
