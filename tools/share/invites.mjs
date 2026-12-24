// Crée une page d'invitation par phrase de src/constants/invites.json : dist/i/fr-1.html, fr-2.html…
// C'est l'app elle-même, avec un autre titre d'aperçu ; public/boot.js remet ensuite l'adresse à « /app/ ».
// Lancé par npm run build:web, après la création du service worker (ces pages ne sont pas mises en cache).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const index = readFileSync(ROOT + 'dist/app/index.html', 'utf8');
const invites = JSON.parse(readFileSync(ROOT + 'src/constants/invites.json', 'utf8'));
const LOCALES = { fr: ['fr_FR', 'en_US'], en: ['en_US', 'fr_FR'] };
const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

mkdirSync(ROOT + 'dist/i', { recursive: true });
for (const [lang, { description, phrases }] of Object.entries(invites)) {
  phrases.forEach((phrase, i) => {
    const name = `${lang}-${i + 1}`;
    let html = index.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
    const tags = {
      'name="description"': description,
      'property="og:title"': phrase,
      'property="og:description"': description,
      'property="og:url"': `https://djym.app/i/${name}`,
      'property="og:locale"': LOCALES[lang][0],
      'property="og:locale:alternate"': LOCALES[lang][1],
    };
    for (const [tag, value] of Object.entries(tags)) {
      const start = `<meta ${tag} content="`;
      const at = html.indexOf(start);
      if (at < 0) throw new Error(`Balise absente de index.html : ${tag}`);
      const from = at + start.length;
      html = html.slice(0, from) + escape(value) + html.slice(html.indexOf('"', from));
    }
    writeFileSync(`${ROOT}dist/i/${name}.html`, html);
  });
}
