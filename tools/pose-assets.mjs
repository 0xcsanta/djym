/**
 * Prépare public/pose/ : le détecteur de posture (MediaPipe) hébergé par djym lui-même.
 * L'analyse se fait dans le navigateur ; servir ces fichiers depuis djym.app évite tout appel à un
 * serveur de Google pendant l'utilisation. Lancé automatiquement par `npm run build:web`.
 *
 * Version 0.10.21 figée volontairement : les versions 1.x envoient des statistiques d'usage à Google.
 */
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '0.10.21';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
const MODEL_SHA256 = '5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules/@mediapipe/tasks-vision');
const to = join(root, 'public/pose');

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

const { version } = JSON.parse(await readFile(join(from, 'package.json'), 'utf8'));
if (version !== VERSION) throw new Error(`@mediapipe/tasks-vision ${version} installé, ${VERSION} attendu`);

const lib = join(to, VERSION);
await mkdir(lib, { recursive: true });
await copyFile(join(from, 'vision_bundle.mjs'), join(lib, 'vision_bundle.mjs'));
await copyFile(join(from, 'wasm/vision_wasm_internal.js'), join(lib, 'vision_wasm_internal.js'));
await copyFile(join(from, 'wasm/vision_wasm_internal.wasm'), join(lib, 'vision_wasm_internal.wasm'));
// petit module chargé par src/lib/pose.web.ts : expose l'API sur window
await writeFile(
  join(lib, 'loader.mjs'),
  "import { PoseLandmarker } from './vision_bundle.mjs';\nwindow.djymPose = PoseLandmarker;\nwindow.dispatchEvent(new Event('djym-pose'));\n",
);

const model = join(lib, 'pose_landmarker_full.task');
const existing = await readFile(model).catch(() => null);
if (!existing || sha256(existing) !== MODEL_SHA256) {
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`Modèle de posture : HTTP ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (sha256(bytes) !== MODEL_SHA256) throw new Error('Modèle de posture : empreinte inattendue, fichier refusé');
  await writeFile(model, bytes);
}
console.log(`public/pose/${VERSION} prêt`);
