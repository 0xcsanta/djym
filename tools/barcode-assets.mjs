/**
 * Prépare public/barcode/ : le lecteur de codes-barres (zxing-wasm, licence MIT) hébergé par djym.
 * Safari sur iPhone n'a pas de lecteur intégré. La lecture se fait dans le navigateur : l'image de la
 * caméra ne quitte pas l'appareil. Lancé automatiquement par `npm run build:web`.
 */
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** À garder identique à BASE dans src/lib/barcode.ts. */
const VERSION = '3.1.9';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules/zxing-wasm');
const to = join(root, 'public/barcode', VERSION);

const { version } = JSON.parse(await readFile(join(from, 'package.json'), 'utf8'));
if (version !== VERSION) throw new Error(`zxing-wasm ${version} installé, ${VERSION} attendu`);

await mkdir(to, { recursive: true });
await copyFile(join(from, 'dist/iife/reader/index.js'), join(to, 'reader.js'));
await copyFile(join(from, 'dist/reader/zxing_reader.wasm'), join(to, 'zxing_reader.wasm'));
await copyFile(join(from, 'LICENSE'), join(to, 'LICENSE.txt'));
console.log(`public/barcode/${VERSION} prêt`);
