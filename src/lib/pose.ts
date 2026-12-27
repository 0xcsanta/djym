/**
 * Détection de posture sur l'appareil (MediaPipe Pose), pour l'analyse de morphologie.
 *
 * Tout se passe dans le navigateur : la photo est lue en mémoire, analysée, puis oubliée en quittant la page. Les fichiers
 * du détecteur viennent de djym.app (voir tools/pose-assets.mjs), aucun autre serveur n'est contacté.
 * Web seulement pour l'instant.
 */
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { BASE_URL } from '@/constants/base-url';
import { combine, measurePose, measureSide, personBox, type Box, type Landmark, type PoseError, type PoseMeasure, type Shot } from '@/lib/morpho-measure';
import type { Depths, Mask } from '@/lib/silhouette';

const BASE = `${BASE_URL}/pose/0.10.21/`;

type Files = { wasmLoaderPath: string; wasmBinaryPath: string };
type Options<T> = { baseOptions: { modelAssetPath: string; delegate: 'CPU' }; runningMode: 'IMAGE' } & T;
type PoseTool = { detect: (image: HTMLCanvasElement) => { landmarks: Landmark[][] }; close: () => void };
type CutTool = {
  segment: (image: HTMLCanvasElement) => {
    confidenceMasks?: { width: number; height: number; getAsFloat32Array: () => Float32Array }[];
    close: () => void;
  };
  close: () => void;
};
type Api = {
  PoseLandmarker: { createFromOptions: (files: Files, options: Options<{ numPoses: number }>) => Promise<PoseTool> };
  ImageSegmenter: {
    createFromOptions: (files: Files, options: Options<{ outputConfidenceMasks: true; outputCategoryMask: false }>) => Promise<CutTool>;
  };
};
type PoseWindow = Window & { djymVision?: Api };

export type Detector = {
  detect: PoseTool['detect'];
  /** la silhouette de la personne, ou null si cet outil n'a pas pu se charger */
  cut: (image: HTMLCanvasElement) => Mask | null;
  close: () => void;
};

export const canAnalyzePhoto = Platform.OS === 'web';
/** Caméra guidée : le navigateur doit donner accès à l'image en direct. */
export const canGuidePhoto = () =>
  canAnalyzePhoto && typeof WebAssembly !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

export type PoseResult =
  /** `picture` : la photo recadrée, à montrer sous les points. À garder en mémoire seulement, jamais à enregistrer. */
  | { ok: true; measure: PoseMeasure; picture: string }
  | { ok: false; error: PoseError | 'cancel' | 'unsupported' | 'load' | 'image' };

/** Charge le détecteur. Le navigateur (et le service worker) garde les fichiers pour la fois suivante. */
function loadApi(): Promise<Api> {
  const w = window as PoseWindow;
  if (w.djymVision) return Promise.resolve(w.djymVision);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const finish = (error?: Error) => {
      clearTimeout(timer);
      window.removeEventListener('djym-pose', ready);
      // en cas d'échec on retire la balise : le prochain essai repart de zéro
      if (error) script.remove();
      if (w.djymVision) resolve(w.djymVision);
      else reject(error ?? new Error('pose_load'));
    };
    const ready = () => finish();
    const timer = setTimeout(() => finish(new Error('pose_timeout')), 60_000);
    window.addEventListener('djym-pose', ready);
    script.type = 'module';
    script.src = `${BASE}vision.mjs`;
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

type Picture = ImageBitmap | HTMLCanvasElement;

const whole = (image: Picture): Box => ({ x: 0, y: 0, width: image.width, height: image.height });

function draw(image: Picture, v: (typeof VARIANTS)[number] = VARIANTS[0], box = whole(image), size = SIZE): HTMLCanvasElement {
  const k = (v.scale * size) / Math.max(box.width, box.height);
  const w = box.width * k;
  const h = box.height * k;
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
  ctx.drawImage(image, box.x, box.y, box.width, box.height, w * v.pad, h * v.pad, w, h);
  return canvas;
}

const nextFrame = () => new Promise<void>((r) => setTimeout(r, 16));

/** Prépare le détecteur. À fermer avec close(). */
export async function openDetector(): Promise<Detector> {
  const { PoseLandmarker, ImageSegmenter } = await loadApi();
  const files = { wasmLoaderPath: `${BASE}vision_wasm_internal.js`, wasmBinaryPath: `${BASE}vision_wasm_internal.wasm` };
  const tool = (name: string) => ({ baseOptions: { modelAssetPath: `${BASE}${name}`, delegate: 'CPU' as const }, runningMode: 'IMAGE' as const });
  const pose = await PoseLandmarker.createFromOptions(files, { ...tool('pose_landmarker_full.task'), numPoses: 2 });
  // sans la silhouette, on garde les longueurs et on se passe des tours
  const cutter = await ImageSegmenter.createFromOptions(files, {
    ...tool('selfie_segmenter.tflite'),
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  }).catch(() => null);
  return {
    detect: (image) => pose.detect(image),
    cut: (image) => {
      try {
        const result = cutter?.segment(image);
        const found = result?.confidenceMasks?.[0];
        // copie : la mémoire de l'outil est réutilisée à l'image suivante
        const mask = found ? { data: found.getAsFloat32Array().slice(), width: found.width, height: found.height } : null;
        result?.close();
        return mask;
      } catch {
        return null;
      }
    },
    close: () => {
      pose.close();
      cutter?.close();
    },
  };
}

/** Détection dans une partie de l'image, points remis à l'échelle de l'image entière. */
function detectIn(detector: Detector, image: Picture, box: Box, size: number): Landmark[][] {
  return detector.detect(draw(image, VARIANTS[0], box, size)).landmarks.map((points) =>
    points.map((p) => ({
      ...p,
      x: (box.x + p.x * box.width) / image.width,
      y: (box.y + p.y * box.height) / image.height,
      z: (p.z * box.width) / image.width,
    })),
  );
}

/** Cherche dans toute l'image, puis de plus près au milieu : à 3 m, une personne n'en occupe qu'une petite partie. */
function find(detector: Detector, image: Picture, size: number): Landmark[][] {
  const people = detectIn(detector, image, whole(image), size);
  if (people.length) return people;
  const { width, height } = image;
  return detectIn(detector, image, { x: width * 0.2, y: height * 0.15, width: width * 0.6, height: height * 0.7 }, size);
}

const LIVE_SIZE = 512;

/** Image de la caméra : la personne la plus grande en premier, vue de près, puis tout ce qui a été trouvé. */
export function detectLive(detector: Detector, image: Picture): Landmark[][] {
  const people = find(detector, image, LIVE_SIZE);
  const box = personBox(people, image);
  const [main] = box ? detectIn(detector, image, box, LIVE_SIZE) : [];
  return main ? [main, ...people] : people;
}

/** La partie de la photo où se trouve la personne, réduite pour l'écran. */
function cutOut(image: Picture, box: Box): string {
  const k = Math.min(1, 1100 / box.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(box.width * k);
  canvas.height = Math.round(box.height * k);
  canvas.getContext('2d')?.drawImage(image, box.x, box.y, box.width, box.height, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

/** La photo analysée plusieurs fois, recadrée sur la personne. */
async function look(detector: Detector, image: Picture): Promise<{ shots: Shot[]; box: Box }> {
  const box = personBox(find(detector, image, SIZE), image) ?? whole(image);
  const shots: Shot[] = [];
  for (const variant of VARIANTS) {
    await nextFrame(); // laisse l'écran respirer entre deux calculs
    const canvas = draw(image, variant, box);
    const { width, height } = canvas;
    shots.push({ people: detector.detect(canvas).landmarks, width, height, pad: variant.pad, flip: variant.flip, mask: detector.cut(canvas) });
  }
  return { shots, box };
}

export async function measurePicture(detector: Detector, image: Picture): Promise<PoseResult> {
  try {
    const { shots, box } = await look(detector, image);
    const result = measurePose(shots, box);
    if (!result.ok) return result;
    const { measure, frame } = result;
    return { ok: true, measure, picture: cutOut(image, { ...frame, x: box.x + frame.x, y: box.y + frame.y }) };
  } catch {
    return { ok: false, error: 'image' };
  }
}

export type SideResult = { ok: true; depths: Depths } | Extract<PoseResult, { ok: false }>;

/** Photo de profil, bras tendus devant : l'épaisseur du corps. */
export async function measureSidePicture(detector: Detector, image: Picture): Promise<SideResult> {
  try {
    const { shots, box } = await look(detector, image);
    return measureSide(shots, box);
  } catch {
    return { ok: false, error: 'image' };
  }
}

/** Nombre de photos de face qu'on peut choisir d'un coup dans la galerie. */
const MAX_PICKED = 3;

/** Ouvre l'appareil photo ou la galerie et lit les photos choisies. */
async function pickImages(source: 'camera' | 'library', count: number): Promise<ImageBitmap[] | 'cancel' | 'image'> {
  const res = await (source === 'camera'
    ? ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
    : ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsMultipleSelection: count > 1, selectionLimit: count })
  ).catch(() => null);
  const uris = res && !res.canceled ? (res.assets ?? []).slice(0, count).map((a) => a.uri) : [];
  if (!uris.length) return 'cancel';
  const images: ImageBitmap[] = [];
  for (const uri of uris) {
    try {
      images.push(await createImageBitmap(await (await fetch(uri)).blob()));
    } catch {
      // illisible : on fait avec les autres
    } finally {
      if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
    }
  }
  return images.length ? images : 'image';
}

async function withPhotos<T>(
  source: 'camera' | 'library',
  count: number,
  onStart: () => void,
  read: (detector: Detector, images: ImageBitmap[]) => Promise<T>,
): Promise<T | { ok: false; error: 'unsupported' | 'cancel' | 'image' | 'load' }> {
  if (!canAnalyzePhoto || typeof WebAssembly === 'undefined' || typeof createImageBitmap === 'undefined')
    return { ok: false, error: 'unsupported' };
  const images = await pickImages(source, count);
  if (images === 'cancel') return { ok: false, error: images };
  onStart();
  if (images === 'image') return { ok: false, error: images };
  try {
    const detector = await openDetector();
    try {
      return await read(detector, images);
    } finally {
      detector.close();
    }
  } catch {
    return { ok: false, error: 'load' };
  } finally {
    for (const image of images) image.close();
  }
}

/** Jusqu'à trois photos de face. Celles qui ne vont pas sont laissées de côté ; si aucune ne va, on dit pourquoi. */
export function analyzeBodyPhoto(source: 'camera' | 'library', onStart: () => void): Promise<PoseResult> {
  return withPhotos<PoseResult>(source, source === 'library' ? MAX_PICKED : 1, onStart, async (detector, images) => {
    const good: Extract<PoseResult, { ok: true }>[] = [];
    let first: PoseResult | null = null;
    for (const image of images) {
      const result = await measurePicture(detector, image);
      if (result.ok) good.push(result);
      else first ??= result;
    }
    if (!good.length) return first ?? { ok: false, error: 'image' };
    const { measure, best } = combine(good.map((g) => g.measure));
    return { ok: true, measure, picture: good[best].picture };
  });
}

/** Une photo de profil, pour les tours. */
export function analyzeSidePhoto(source: 'camera' | 'library', onStart: () => void): Promise<SideResult> {
  return withPhotos<SideResult>(source, 1, onStart, (detector, [image]) => measureSidePicture(detector, image));
}
