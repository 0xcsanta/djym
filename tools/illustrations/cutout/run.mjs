// Détoure les images de tools/illustrations/out, les enregistre dans public/exercise-media/djym
// et met à jour la liste src/lib/exercise-art.ts. macOS seulement (détourage de Vision, en local).
// Lancer : npm install --no-save playwright, puis BROWSER_PATH=/chemin/du/navigateur node tools/illustrations/cutout/run.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const HERE = join(ROOT, 'tools/illustrations/cutout');
const IN = join(ROOT, 'tools/illustrations/out');
const OUT = join(ROOT, 'public/exercise-media/djym');
const SIZE = 640;
// Début et fin presque identiques : on ne garde que la première image, sans animation.
// À retirer d'ici quand l'image « end » aura été refaite.
const STILL = new Set([
  'barbell_seated_calf_raise',
  'barbell_shrug',
  'cable_shrugs',
  'calf_press_on_the_leg_press_machine',
  'calf_raises_-_with_bands',
  'donkey_calf_raises',
  'dumbbell_one-arm_shoulder_press',
  'dumbbell_seated_one-leg_calf_raise',
  'dumbbell_shrug',
  'leg_press',
  'seated_calf_raise',
  'standing_calf_raises',
]);
// Images qui ne montrent pas le bon mouvement : à refaire, puis à retirer d'ici.
// (haltère au lieu de la poulie, debout au lieu d'allongé sur le banc incliné)
const WRONG = new Set(['cable_one_arm_tricep_extension', 'cable_incline_pushdown']);

const options = JSON.parse(readFileSync(join(HERE, 'options.json'), 'utf8'));
const known = new Set(
  ['prompts.json', 'prompts_everkinetic.json'].flatMap((f) => JSON.parse(readFileSync(join(IN, '..', f), 'utf8')).map((e) => e.slug)),
);
const jobs = readdirSync(IN)
  .filter((f) => f.endsWith('-start.png') && known.has(f.slice(0, -10)) && !WRONG.has(f.slice(0, -10)))
  .map((f) => f.slice(0, -10))
  .sort()
  .map((slug) => ({
    slug,
    frames: ['start', 'end'].filter((e) => existsSync(join(IN, `${slug}-${e}.png`)) && !(e === 'end' && STILL.has(slug))),
  }));

const masks = mkdtempSync(join(tmpdir(), 'djym-masks-'));
execFileSync('swiftc', ['-O', join(HERE, 'mask.swift'), '-o', join(masks, 'mask')]);
execFileSync(join(masks, 'mask'), [masks, ...jobs.flatMap((j) => j.frames.map((e) => join(IN, `${j.slug}-${e}.png`)))]);

const png = (file) => 'data:image/png;base64,' + readFileSync(file).toString('base64');
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH, headless: true });
const page = await browser.newPage();
await page.addScriptTag({ path: join(HERE, 'cut.js') });
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const { slug, frames } of jobs) {
  const input = frames.map((e) => ({
    src: png(join(IN, `${slug}-${e}.png`)),
    opt: { mask: png(join(masks, `${slug}-${e}.png`)), ...options[slug], ...options[`${slug}-${e}`] },
  }));
  const images = await page.evaluate(([list, size]) => window.pair(list, size), [input, SIZE]);
  images.forEach((url, i) => writeFileSync(join(OUT, `${slug}-${frames[i]}.webp`), Buffer.from(url.split(',')[1], 'base64')));
}
await browser.close();
rmSync(masks, { recursive: true, force: true });

const list = (frames) => jobs.filter((j) => j.frames.length === frames).map((j) => `  '${j.slug}',`).join('\n');
writeFileSync(
  join(ROOT, 'src/lib/exercise-art.ts'),
  `// Fichier écrit par tools/illustrations/cutout/run.mjs : ne pas modifier à la main.
/** Exercices illustrés par djym (public/exercise-media/djym) : début et fin du mouvement. */
export const ART_PAIR: ReadonlySet<string> = new Set([\n${list(2)}\n]);

/** Une seule image pour l'instant. */
export const ART_STILL: ReadonlySet<string> = new Set([\n${list(1)}\n]);
`,
);
console.log(`${jobs.length} exercices`);
