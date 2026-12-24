// Assemble ce qui est mis en ligne : la vitrine (site/) sur djym.app, l'app (dist/app, faite par expo export) sur djym.app/app.
// Lancé par npm run build:web, avant la création du service worker.
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const DIST = ROOT + 'dist/';
const { baseUrl } = JSON.parse(readFileSync(ROOT + 'app.json', 'utf8')).expo.experiments;

// restes d'une construction précédente
for (const name of readdirSync(DIST)) if (name !== 'app') rmSync(DIST + name, { recursive: true });

// public/index.html garde des adresses sans /app pour marcher aussi avec npm run web
let html = readFileSync(DIST + 'app/index.html', 'utf8');
for (const link of ['href="/manifest.json"', 'href="/icon-192.png"', 'src="/boot.js"']) {
  if (!html.includes(link)) throw new Error(`Lien absent de index.html : ${link}`);
  html = html.replace(link, link.replace('"/', `"${baseUrl}/`));
}
writeFileSync(DIST + 'app/index.html', html);

// GitHub Pages n'a qu'une page 404 pour tout le site. C'est l'app : elle ouvre les adresses comme /app/routine/…,
// et public/boot.js y renvoie les anciennes (/verify des emails, /admin…).
writeFileSync(DIST + '404.html', html);

cpSync(ROOT + 'site', DIST, { recursive: true, filter: (path) => !path.endsWith('.DS_Store') });
// adresses utilisées ailleurs : emails Supabase et aperçus de liens déjà partagés
for (const name of ['icon-192.png', 'og.jpg']) cpSync(ROOT + 'public/' + name, DIST + name);
// les navigateurs demandent toujours /favicon.ico : sans lui, Safari garde l'ancienne icône en mémoire
cpSync(DIST + 'app/favicon.ico', DIST + 'favicon.ico');
writeFileSync(DIST + '.nojekyll', '');
