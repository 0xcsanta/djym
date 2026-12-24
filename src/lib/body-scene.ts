/** Scène 3D du mannequin (web seulement) : dessine à la demande, tourne au doigt, dit quel muscle est touché. */
import type { BufferAttribute } from 'three';

import { loadBodyMesh, MESH_ZONES, type BodyMesh } from '@/lib/body-mesh';
import type { Zone } from '@/lib/zones';

/**
 * Mode « heat » : 0 pas travaillé (blanc), 1 beaucoup travaillé (rouge fluo).
 * Mode « charge » : repos déjà pris, de 0 à 1. En dessous de 1, un courant vert remonte dans le muscle.
 */
export type Heat = Partial<Record<Zone, number>>;

export type BodyMode = 'heat' | 'charge';

export type BodyScene = {
  setHeat: (heat: Heat) => void;
  setSelected: (zone: Zone | null) => void;
  /** tourne jusqu'à cet angle (0 de face, π de dos) */
  turnTo: (angle: number) => void;
  /** image du mannequin sous cet angle, sans fond ni muscle choisi */
  photo: (angle: number, width: number, height: number) => HTMLCanvasElement;
  dispose: () => void;
};

type Options = {
  canvas: HTMLCanvasElement;
  female: boolean;
  mode?: BodyMode;
  /** page blanche : mannequin un peu plus gris, pour qu'il s'en détache */
  light?: boolean;
  /** muscle touché, ou null à côté */
  onPick: (zone: Zone | null) => void;
  /** la face montrée a changé pendant qu'on tourne */
  onSide: (side: 'front' | 'back') => void;
};

const meshes = new Map<boolean, Promise<BodyMesh>>();
function meshFor(female: boolean) {
  let m = meshes.get(female);
  if (!m) {
    m = loadBodyMesh(female);
    m.catch(() => meshes.delete(female));
    meshes.set(female, m);
  }
  return m;
}

const VERTEX_HEAD = `
attribute float aHeat0; attribute float aHeat1; attribute float aPick; attribute float aMuscle; attribute float aGroove; attribute float aCloth; attribute float aUnder;
uniform float uMix;
varying float vHeat; varying float vPick; varying float vMuscle; varying float vGroove; varying float vCloth; varying float vUnder; varying float vUp;
`;
const VERTEX_BODY = `
vHeat = mix(aHeat0, aHeat1, uMix); vPick = aPick; vMuscle = aMuscle; vGroove = aGroove; vCloth = aCloth; vUnder = aUnder; vUp = position.y;
`;
const FRAGMENT_HEAD = `
varying float vHeat; varying float vPick; varying float vMuscle; varying float vGroove; varying float vCloth; varying float vUnder; varying float vUp;
uniform float uTime;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
`;
// argile claire, short sombre, puis le dégradé blanc → rouge pastel → rouge fluo sur les muscles
const FRAGMENT_COLOR = `
float inside = smoothstep(0.0, 0.06, vMuscle);
float cloth = smoothstep(-0.012, 0.012, vCloth);
vec3 base = mix(lin(vec3(0.87, 0.87, 0.85)), lin(vec3(0.23, 0.24, 0.235)), cloth);
vec3 warm = vHeat < 0.5
  ? mix(lin(vec3(1.0, 0.82, 0.80)), lin(vec3(1.0, 0.45, 0.44)), vHeat * 2.0)
  : mix(lin(vec3(1.0, 0.45, 0.44)), lin(vec3(1.0, 0.05, 0.12)), vHeat * 2.0 - 1.0);
float shown = inside * smoothstep(0.0, 0.1, vHeat) * mix(1.0, vUnder * 0.75, cloth);
vec3 tint = mix(base, warm * mix(1.0, 0.65, cloth), shown);
tint = mix(mix(tint, base, 0.4) * 0.8, tint, mix(smoothstep(0.0, 0.1, vGroove), 1.0, cloth));
tint *= mix(0.7, 1.0, smoothstep(0.0, 0.03, abs(vCloth)));
float edge = vPick * smoothstep(0.0, 0.03, vMuscle) * (1.0 - smoothstep(0.05, 0.12, vMuscle));
tint = mix(tint, lin(vec3(0.83, 1.0, 0.23)), edge);
diffuseColor.rgb = tint;
`;
const FRAGMENT_GLOW = `
totalEmissiveRadiance += vec3(1.0, 0.02, 0.08) * shown * pow(vHeat, 3.0) * 0.4 + lin(vec3(0.83, 1.0, 0.23)) * edge * 0.6;
`;

// muscle vide : vert presque noir ; il s'éclaircit en se rechargeant, et des vagues de courant le remontent
const CHARGE_COLOR = `
float inside = smoothstep(0.0, 0.06, vMuscle);
float cloth = smoothstep(-0.012, 0.012, vCloth);
vec3 base = mix(lin(vec3(0.50, 0.52, 0.50)), lin(vec3(0.17, 0.18, 0.175)), cloth);
float busy = 1.0 - smoothstep(0.97, 0.995, vHeat);
float shown = inside * mix(1.0, vUnder * 0.75, cloth);
vec3 full = lin(vec3(0.36, 0.86, 0.52));
vec3 level = mix(lin(vec3(0.09, 0.20, 0.13)), lin(vec3(0.15, 0.40, 0.24)), vHeat);
float wave = fract(vUp * 0.5 - uTime * 0.6);
float flow = busy * pow(wave, 6.0) * smoothstep(1.0, 0.93, wave);
vec3 tint = mix(base, mix(full, level, busy) * mix(1.0, 0.6, cloth), shown);
tint = mix(mix(tint, base, 0.3) * 0.75, tint, mix(smoothstep(0.0, 0.1, vGroove), 1.0, cloth));
tint *= mix(0.7, 1.0, smoothstep(0.0, 0.03, abs(vCloth)));
float edge = vPick * smoothstep(0.0, 0.03, vMuscle) * (1.0 - smoothstep(0.05, 0.12, vMuscle));
tint = mix(tint, vec3(1.0), edge);
diffuseColor.rgb = tint;
`;
const CHARGE_GLOW = `
totalEmissiveRadiance += lin(vec3(0.35, 1.0, 0.50)) * shown * flow * 1.5 + vec3(0.7) * edge;
`;

const REVEAL = 1500;
const MIX = 500;

export async function createBodyScene({ canvas, female, mode = 'heat', light = false, onPick, onSide }: Options): Promise<BodyScene> {
  const [T, mesh] = await Promise.all([import('three'), meshFor(female)]);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;

  const count = mesh.zone.length;
  const geometry = new T.BufferGeometry();
  const float = (name: string, data: Float32Array) => {
    const a = new T.BufferAttribute(data, 1);
    geometry.setAttribute(name, a);
    return a;
  };
  geometry.setAttribute('position', new T.BufferAttribute(mesh.positions, 3));
  geometry.setIndex(new T.BufferAttribute(mesh.index, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  float('aMuscle', mesh.muscle);
  float('aGroove', mesh.groove);
  float('aCloth', mesh.cloth);
  // sous le tissu, on devine seulement les fessiers, le haut de la hanche, les pectoraux et le dos
  const seen = new Set<number>((['glutes', 'abductors', 'chest', 'back'] as const).map((z) => MESH_ZONES.indexOf(z)));
  float('aUnder', Float32Array.from(mesh.zone, (z) => (seen.has(z) ? 1 : 0)));
  const from = float('aHeat0', new Float32Array(count));
  const to = float('aHeat1', new Float32Array(count));
  const pick = float('aPick', new Float32Array(count));

  const charging = mode === 'charge';
  const uMix = { value: 1 };
  const uTime = { value: 0 };
  const material = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uMix = uMix;
    shader.uniforms.uTime = uTime;
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>${VERTEX_BODY}`);
    shader.fragmentShader =
      FRAGMENT_HEAD +
      shader.fragmentShader
        .replace('#include <color_fragment>', charging ? CHARGE_COLOR : light ? FRAGMENT_COLOR.replace('0.87, 0.87, 0.85', '0.74, 0.75, 0.72') : FRAGMENT_COLOR)
        .replace('#include <emissivemap_fragment>', charging ? CHARGE_GLOW : FRAGMENT_GLOW);
  };
  const body = new T.Mesh(geometry, material);
  const box = geometry.boundingBox!;
  body.position.y = -(box.min.y + box.max.y) / 2;
  const turntable = new T.Group();
  turntable.add(body);

  // ombre douce au sol
  const ground = document.createElement('canvas');
  ground.width = ground.height = 128;
  const g = ground.getContext('2d')!;
  const fade = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  const tint = light ? '40, 46, 30' : charging ? '74, 222, 128' : '212, 255, 58';
  fade.addColorStop(0, `rgba(${tint}, ${light ? 0.28 : charging ? 0.5 : 0.2})`);
  fade.addColorStop(1, `rgba(${tint}, 0)`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const glow = new T.CanvasTexture(ground);
  const floor = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = body.position.y + box.min.y;

  const scene = new T.Scene();
  scene.add(turntable, floor);
  scene.add(new T.HemisphereLight('#ffffff', '#2a2d25', 0.75));
  for (const [color, power, x, y, z] of [
    ['#ffffff', 2.7, -7, 9, 7],
    ['#dfe8ff', 0.55, 8, 3, 6],
    ['#ffffff', 1.6, 5, 6, -8],
    ['#ffffff', 1.6, -6, 4, -7],
  ] as const) {
    const lamp = new T.DirectionalLight(color, power);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }

  const half = (box.max.y - box.min.y) / 2 + 0.35;
  const camera = new T.PerspectiveCamera(18, 1, 10, 200);
  const distance = half / Math.tan((9 * Math.PI) / 180) + 1.5;
  camera.position.set(0, half * 0.12, distance);
  camera.lookAt(0, 0, 0);

  let angle = 0;
  let speed = 0;
  let target: number | null = null;
  let side: 'front' | 'back' = 'front';
  let mixStart = -1;
  let reveal = calm ? -1 : -2; // -2 : en attente du premier dessin
  let frame = 0;
  let timer = 0;
  let last = 0;
  let dead = false;
  /** un muscle se recharge : l'image bouge toute seule */
  let flowing = false;

  const draw = (now: number) => {
    frame = 0;
    if (dead) return;
    const dt = Math.min(50, last ? now - last : 16);
    last = now;
    let moving = false;

    if (reveal === -2) reveal = now;
    if (reveal > 0) {
      // première apparition : un tour sur lui-même, puis de face
      const k = Math.min(1, (now - reveal) / REVEAL);
      angle = -Math.PI * 2 * (1 - k) ** 3;
      if (k < 1) moving = true;
      else {
        reveal = -1;
        angle = 0;
      }
    } else if (target !== null) {
      const gap = target - angle;
      angle += gap * (calm ? 1 : 1 - Math.exp(-dt / 110));
      if (Math.abs(gap) < 0.004) {
        angle = target;
        target = null;
      } else moving = true;
    } else if (Math.abs(speed) > 0.0002) {
      angle += speed * dt;
      speed *= Math.exp(-dt / 260);
      moving = true;
    }
    if (mixStart >= 0) {
      if (mixStart === 0) mixStart = now;
      const k = Math.min(1, (now - mixStart) / (calm ? 1 : MIX));
      uMix.value = k * k * (3 - 2 * k);
      if (k < 1) moving = true;
      else mixStart = -1;
    }
    const facing = Math.cos(angle) >= 0 ? 'front' : 'back';
    if (facing !== side && reveal === -1) onSide(facing);
    side = facing;

    turntable.rotation.y = angle;
    if (flowing) uTime.value = (now / 1000) % 1000;
    renderer.render(scene, camera);
    if (moving) request();
    else {
      last = 0;
      // le courant n'a pas besoin de 60 images par seconde : on ménage la batterie du téléphone
      if (flowing && !document.hidden) timer = window.setTimeout(request, 40);
    }
  };
  const request = () => {
    clearTimeout(timer);
    if (!frame && !dead) frame = requestAnimationFrame(draw);
  };

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return; // onglet caché
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    request();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  // --- doigt : glisser fait tourner, toucher choisit ------------------------------------------
  const ray = new T.Raycaster();
  let grab: { id: number; x: number; y: number; at: number; lastX: number; lastAt: number; moved: boolean } | null = null;
  const down = (e: PointerEvent) => {
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, lastX: e.clientX, lastAt: e.timeStamp, moved: false };
    speed = 0;
    target = null;
    reveal = -1;
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!grab || grab.id !== e.pointerId) return;
    const dx = e.clientX - grab.lastX;
    if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 6) grab.moved = true;
    if (!grab.moved) return;
    const turn = (dx / Math.max(1, canvas.clientWidth)) * Math.PI * 1.3;
    angle += turn;
    speed = turn / Math.max(8, e.timeStamp - grab.lastAt);
    grab.lastX = e.clientX;
    grab.lastAt = e.timeStamp;
    request();
  };
  const up = (e: PointerEvent) => {
    if (!grab || grab.id !== e.pointerId) return;
    const { moved, lastAt } = grab;
    grab = null;
    if (moved) {
      if (e.timeStamp - lastAt > 80) speed = 0;
      request();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2),
      camera,
    );
    const hit = ray.intersectObject(body)[0];
    if (!hit?.face) return onPick(null);
    // le plus « à l'intérieur » d'un muscle parmi les trois coins de la face touchée
    const best = [hit.face.a, hit.face.b, hit.face.c].sort((a, b) => mesh.muscle[b] - mesh.muscle[a])[0];
    const zone = mesh.muscle[best] > -0.12 ? MESH_ZONES[mesh.zone[best]] : undefined;
    onPick(zone ?? null);
  };
  const cancel = () => {
    grab = null;
    speed = 0;
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancel);
  // iOS libère la mémoire graphique en arrière-plan : on redessine au retour
  canvas.addEventListener('webglcontextrestored', request);
  document.addEventListener('visibilitychange', request);

  const fill = (attr: BufferAttribute, valueOf: (zone: number) => number) => {
    const data = attr.array as Float32Array;
    for (let i = 0; i < count; i++) data[i] = valueOf(mesh.zone[i]);
    attr.needsUpdate = true;
  };
  let current: number[] = MESH_ZONES.map(() => 0);

  resize();
  return {
    setHeat: (heat) => {
      const next = MESH_ZONES.map((z) => Math.min(1, Math.max(0, heat[z] ?? 0)));
      flowing = charging && !calm && next.some((v) => v < 1);
      if (next.every((v, i) => v === current[i])) return;
      fill(from, (z) => current[z] ?? 0);
      fill(to, (z) => next[z] ?? 0);
      current = next;
      uMix.value = 0;
      mixStart = 0;
      request();
    },
    setSelected: (zone) => {
      const i = zone ? MESH_ZONES.indexOf(zone) : -1;
      fill(pick, (z) => (z === i ? 1 : 0));
      request();
    },
    turnTo: (a) => {
      // par le chemin le plus court
      const turns = Math.round((angle - a) / (Math.PI * 2));
      target = a + turns * Math.PI * 2;
      reveal = -1;
      speed = 0;
      request();
    },
    photo: (a, width, height) => {
      const picked = (pick.array as Float32Array).slice();
      const mix = uMix.value;
      fill(pick, () => 0);
      uMix.value = 1;
      turntable.rotation.y = a;
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const copy = document.createElement('canvas');
      copy.width = width;
      copy.height = height;
      // à copier tout de suite : le navigateur vide le dessin 3D à l'image suivante
      copy.getContext('2d')?.drawImage(canvas, 0, 0);
      (pick.array as Float32Array).set(picked);
      pick.needsUpdate = true;
      uMix.value = mix;
      resize();
      return copy;
    },
    dispose: () => {
      dead = true;
      if (frame) cancelAnimationFrame(frame);
      clearTimeout(timer);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('webglcontextrestored', request);
      document.removeEventListener('visibilitychange', request);
      geometry.dispose();
      material.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      glow.dispose();
      renderer.dispose();
    },
  };
}
