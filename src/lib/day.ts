/** Date du jour au format AAAA-MM-JJ, à l'heure du téléphone. */
export function localDay(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Le jour situé `days` jours après (ou avant) un jour donné. Calculé à midi : les changements d'heure ne le décalent pas. */
export function shiftDay(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + days);
  return localDay(d);
}
