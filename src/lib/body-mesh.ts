/**
 * Corps en 3D (public/body3d) : lecture du fichier et reconstruction des faces.
 * Fichier compressé (gzip), dans l'ordre : nombre de points de base, nombre de faces, positions (x, y, z en
 * millièmes), faces de base (écarts), puis pour chaque point : distance au bord du muscle, distance au muscle
 * voisin, distance au bord du vêtement, et numéro de la zone. Produit par tools/body3d/build.py.
 */
import { BASE_URL } from '@/constants/base-url';
import { ZONES } from '@/lib/zones';

/** Même ordre que ZONES dans tools/body3d/muscles.py : ne pas changer sans refaire les fichiers. */
export const MESH_ZONES = [
  'chest', 'back', 'front_shoulder', 'side_shoulder', 'rear_shoulder', 'biceps', 'triceps', 'forearms', 'traps',
  'abs', 'lower_back', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors',
] as const satisfies readonly (typeof ZONES)[number][];

export type BodyMesh = {
  positions: Float32Array;
  index: Uint32Array;
  /** > 0 à l'intérieur d'un muscle */
  muscle: Float32Array;
  /** 0 au creux entre deux muscles */
  groove: Float32Array;
  /** > 0 sous un vêtement */
  cloth: Float32Array;
  /** rang dans MESH_ZONES, ou 255 */
  zone: Uint8Array;
};

async function unzip(res: Response): Promise<ArrayBuffer> {
  const raw = await res.arrayBuffer();
  const head = new Uint8Array(raw, 0, 2);
  // certains serveurs décompressent déjà d'eux-mêmes
  if (head[0] !== 0x1f || head[1] !== 0x8b) return raw;
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

export async function loadBodyMesh(female: boolean): Promise<BodyMesh> {
  const res = await fetch(`${BASE_URL}/body3d/1/body-${female ? 'f' : 'm'}.bin`);
  if (!res.ok) throw new Error(`body3d ${res.status}`);
  const buf = await unzip(res);
  const [base, faces] = new Uint32Array(buf, 0, 2);

  let at = 8 + 0;
  // le nombre de points se déduit de la taille : 6 octets de position et 4 d'attributs par point
  const count = (buf.byteLength - 8 - faces * 8) / 10;
  if (!Number.isInteger(count) || count < base) throw new Error('body3d');
  const packed = new Int16Array(buf, at, count * 3);
  at += count * 6;
  const deltas = new Int16Array(buf, at, faces * 4);
  at += faces * 8;
  const int8 = () => {
    const src = new Int8Array(buf, at, count);
    at += count;
    return Float32Array.from(src, (v) => v / 500);
  };
  const muscle = int8();
  const groove = int8();
  const cloth = int8();
  const zone = new Uint8Array(buf, at, count);
  // devant du tibia : quelques points marqués « muscle » sans zone, c'est de la peau
  for (let i = 0; i < count; i++) if (zone[i] === 255) muscle[i] = Math.min(muscle[i], -0.05);

  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) positions[i * 3 + k] = packed[k * count + i] / 1000;

  const quads = new Uint32Array(faces * 4);
  for (let i = 0, v = 0; i < quads.length; i++) quads[i] = v += deltas[i];

  // chaque face est coupée en quatre : un point au milieu de chaque côté et un au centre
  const edges = new Map<number, number>();
  const side = new Uint32Array(faces * 4);
  for (let f = 0; f < faces; f++)
    for (let k = 0; k < 4; k++) {
      const a = quads[f * 4 + k];
      const b = quads[f * 4 + ((k + 1) % 4)];
      const key = Math.min(a, b) * 65536 + Math.max(a, b);
      let id = edges.get(key);
      if (id === undefined) edges.set(key, (id = edges.size));
      side[f * 4 + k] = base + id;
    }
  const centers = base + edges.size;
  if (centers + faces !== count) throw new Error('body3d');
  const index = new Uint32Array(faces * 4 * 6);
  let n = 0;
  for (let f = 0; f < faces; f++)
    for (let k = 0; k < 4; k++) {
      const corner = quads[f * 4 + k];
      const next = side[f * 4 + k];
      const prev = side[f * 4 + ((k + 3) % 4)];
      const c = centers + f;
      index[n++] = corner;
      index[n++] = next;
      index[n++] = c;
      index[n++] = corner;
      index[n++] = c;
      index[n++] = prev;
    }
  return { positions, index, muscle, groove, cloth, zone };
}
