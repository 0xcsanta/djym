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
const MODELS = [
  {
    // les articulations
    file: 'pose_landmarker_full.task',
    url: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
    hash: '5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1',
  },
  {
    // la silhouette (250 Ko)
    file: 'selfie_segmenter.tflite',
    url: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite',
    hash: '191ac9529ae506ee0beefa6b2c945a172dab9d07d1e802a290a4e4038226658b',
  },
];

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
// petit module chargé par src/lib/pose.ts : expose l'API sur window. Ces fichiers restent longtemps dans le cache du
// téléphone : s'il change, il lui faut un nouveau nom.
await writeFile(
  join(lib, 'vision.mjs'),
  "import { ImageSegmenter, PoseLandmarker } from './vision_bundle.mjs';\nwindow.djymVision = { ImageSegmenter, PoseLandmarker };\nwindow.dispatchEvent(new Event('djym-pose'));\n",
);
// ancien nom, tant que des téléphones ont encore la version d'avant
await writeFile(
  join(lib, 'loader.mjs'),
  "import { PoseLandmarker } from './vision_bundle.mjs';\nwindow.djymPose = PoseLandmarker;\nwindow.dispatchEvent(new Event('djym-pose'));\n",
);

for (const { file, url, hash } of MODELS) {
  const path = join(lib, file);
  const existing = await readFile(path).catch(() => null);
  if (existing && sha256(existing) === hash) continue;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${file} : HTTP ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (sha256(bytes) !== hash) throw new Error(`${file} : empreinte inattendue, fichier refusé`);
  await writeFile(path, bytes);
}
console.log(`public/pose/${VERSION} prêt`);
