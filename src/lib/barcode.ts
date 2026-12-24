/**
 * Lecture des codes-barres sur l'appareil (zxing-wasm), avec la caméra ou une photo.
 *
 * Safari sur iPhone n'a pas de lecteur intégré : djym héberge le sien (voir tools/barcode-assets.mjs).
 * Les images sont lues en mémoire puis oubliées, seul le numéro du code sert ensuite.
 * Web seulement pour l'instant.
 */
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { BASE_URL } from '@/constants/base-url';
import { isBarcode } from '@/lib/nutrition';

const BASE = `${BASE_URL}/barcode/3.1.9/`;

type Reader = {
  prepareZXingModule: (o: { overrides: { locateFile: (path: string, prefix: string) => string }; fireImmediately: true }) => Promise<unknown>;
  readBarcodes: (
    image: ImageData,
    options: { formats: string[]; tryHarder: boolean; maxNumberOfSymbols: number },
  ) => Promise<{ text: string; isValid: boolean }[]>;
};
type ReaderWindow = Window & { ZXingWASM?: Reader };

export const canScanBarcode = Platform.OS === 'web';

let loading: Promise<Reader> | null = null;

/** Charge le lecteur (≈ 1 Mo, gardé en cache ensuite). En cas d'échec, le prochain appel réessaie. */
export function loadBarcodeReader(): Promise<Reader> {
  loading ??= (async () => {
    const w = window as ReaderWindow;
    if (!w.ZXingWASM)
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `${BASE}reader.js`;
        script.onload = () => resolve();
        script.onerror = () => {
          script.remove();
          reject(new Error('barcode_load'));
        };
        document.head.appendChild(script);
      });
    const reader = w.ZXingWASM;
    if (!reader) throw new Error('barcode_load');
    await reader.prepareZXingModule({
      overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? `${BASE}${path}` : prefix + path) },
      fireImmediately: true,
    });
    return reader;
  })().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

/** Numéro du premier code-barres de produit trouvé dans l'image, ou null. */
export async function readBarcode(image: ImageData): Promise<string | null> {
  const reader = await loadBarcodeReader();
  const found = await reader.readBarcodes(image, {
    formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'],
    tryHarder: true,
    maxNumberOfSymbols: 1,
  });
  return found.find((f) => f.isValid && isBarcode(f.text))?.text ?? null;
}

const PHOTO_SIZE = 1600;

/** Photo du code-barres -> numéro. Secours quand la caméra en direct est refusée. */
export async function scanBarcodePhoto(): Promise<string | 'cancel' | 'none' | 'load'> {
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 }).catch(() => null);
  if (!res || res.canceled || !res.assets?.[0]) return 'cancel';
  try {
    await loadBarcodeReader();
  } catch {
    return 'load';
  }
  try {
    const img = new Image();
    img.src = res.assets[0].uri;
    await img.decode();
    const scale = Math.min(1, PHOTO_SIZE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'none';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return (await readBarcode(ctx.getImageData(0, 0, canvas.width, canvas.height))) ?? 'none';
  } catch {
    return 'none';
  }
}
