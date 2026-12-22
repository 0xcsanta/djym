/** Ouvre le sélecteur de fichiers du navigateur et lit les fichiers texte choisis. Tableau vide si annulé. */
export function pickTextFiles(accept: string, maxBytes: number): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = true;
    input.addEventListener('cancel', () => resolve([]));
    input.addEventListener('change', () => {
      const files = [...(input.files ?? [])];
      if (files.some((f) => f.size > maxBytes)) reject(new Error('too_big'));
      else Promise.all(files.map((f) => f.text())).then(resolve, reject);
    });
    input.click();
  });
}
