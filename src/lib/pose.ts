/**
 * Détection de posture sur l'appareil (MediaPipe Pose), pour l'analyse de morphologie.
 *
 * Tout se passe dans le navigateur : la photo est lue en mémoire, analysée, puis oubliée. Les fichiers
 * du détecteur viennent de djym.app (voir tools/pose-assets.mjs), aucun autre serveur n'est contacté.
 * Web seulement pour l'instant.
 */
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { measurePose, type Landmark, type PoseError, type PoseMeasure, type Shot } from '@/lib/morpho-measure';

const BASE = '/pose/0.10.21/';

type Detector = { detect: (image: HTMLCanvasElement) => { landmarks: Landmark[][] }; close: () => void };
type DetectorCtor = {
  createFromOptions: (
    files: { wasmLoaderPath: string; wasmBinaryPath: string },
    options: {
      baseOptions: { modelAssetPath: string; delegate: 'CPU' };
      runningMode: 'IMAGE';
      numPoses: number;
    },
  ) => Promise<Detector>;
};
type PoseWindow = Window & { djymPose?: DetectorCtor };

export const canAnalyzePhoto = Platform.OS === 'web';

export type PoseResult =
  | { ok: true; measure: PoseMeasure }
  | { ok: false; error: PoseError | 'cancel' | 'unsupported' | 'load' | 'image' };

/** Charge le détecteur. Le navigateur (et le service worker) garde les fichiers pour la fois suivante. */
function loadApi(): Promise<DetectorCtor> {
  const w = window as PoseWindow;
  if (w.djymPose) return Promise.resolve(w.djymPose);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const finish = (error?: Error) => {
      clearTimeout(timer);
      window.removeEventListener('djym-pose', ready);
      // en cas d'échec on retire la balise : le prochain essai repart de zéro
      if (error) script.remove();
      if (w.djymPose) resolve(w.djymPose);
      else reject(error ?? new Error('pose_load'));
    };
    const ready = () => finish();
    const timer = setTimeout(() => finish(new Error('pose_timeout')), 60_000);
    window.addEventListener('djym-pose', ready);
    script.type = 'module';
    script.src = `${BASE}loader.mjs`;
    script.onerror = () => finish(new Error('pose_load'));
    document.head.appendChild(script);
  });
}

const SIZE = 1024;
/**
 * La même photo est analysée plusieurs fois, en miroir et à d'autres tailles : la médiane est plus
 * juste qu'une seule mesure, et l'écart entre les essais dit si on peut s'y fier.
 */
const VARIANTS = [
  { scale: 1, pad: 0, flip: false },
  { scale: 1, pad: 0, flip: true },
  { scale: 0.8, pad: 0.08, flip: false },
  { scale: 0.8, pad: 0.08, flip: true },
  { scale: 0.62, pad: 0.2, flip: false },
  { scale: 0.62, pad: 0.2, flip: true },
];

function draw(image: ImageBitmap, v: (typeof VARIANTS)[number]): HTMLCanvasElement {
  const k = (v.scale * SIZE) / Math.max(image.width, image.height);
  const w = image.width * k;
  const h = image.height * k;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * (1 + 2 * v.pad));
  canvas.height = Math.round(h * (1 + 2 * v.pad));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (v.flip) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(image, w * v.pad, h * v.pad, w, h);
  return canvas;
}

const nextFrame = () => new Promise<void>((r) => setTimeout(r, 16));

/** Ouvre l'appareil photo ou la galerie, puis mesure les proportions. `onStart` : photo choisie, l'analyse démarre. */
export async function analyzeBodyPhoto(source: 'camera' | 'library', onStart: () => void): Promise<PoseResult> {
  if (!canAnalyzePhoto || typeof WebAssembly === 'undefined' || typeof createImageBitmap === 'undefined')
    return { ok: false, error: 'unsupported' };
  const pick = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const res = await pick({ mediaTypes: ['images'], quality: 1 }).catch(() => null);
  const uri = res && !res.canceled ? res.assets?.[0]?.uri : undefined;
  if (!uri) return { ok: false, error: 'cancel' };
  onStart();

  let image: ImageBitmap;
  try {
    image = await createImageBitmap(await (await fetch(uri)).blob());
  } catch {
    return { ok: false, error: 'image' };
  } finally {
    if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
  }

  let detector: Detector | null = null;
  try {
    const api = await loadApi();
    detector = await api.createFromOptions(
      { wasmLoaderPath: `${BASE}vision_wasm_internal.js`, wasmBinaryPath: `${BASE}vision_wasm_internal.wasm` },
      {
        baseOptions: { modelAssetPath: `${BASE}pose_landmarker_full.task`, delegate: 'CPU' },
        runningMode: 'IMAGE',
        numPoses: 2,
      },
    );
  } catch {
    image.close();
    return { ok: false, error: 'load' };
  }

  try {
    const shots: Shot[] = [];
    for (const variant of VARIANTS) {
      await nextFrame(); // laisse l'écran respirer entre deux calculs
      const canvas = draw(image, variant);
      const { width, height } = canvas;
      shots.push({ people: detector.detect(canvas).landmarks, width, height, pad: variant.pad, flip: variant.flip });
    }
    return measurePose(shots, { width: image.width, height: image.height });
  } catch {
    return { ok: false, error: 'image' };
  } finally {
    image.close();
    detector.close();
  }
}
