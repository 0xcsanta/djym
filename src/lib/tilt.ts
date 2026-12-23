/**
 * Inclinaison du téléphone, lue sur son capteur de mouvement (web). Sert de niveau à bulle avant la photo :
 * les valeurs restent en mémoire, rien n'est gardé.
 */
import type { Tilt } from '@/lib/morpho-measure';

type MotionCtor = { requestPermission?: () => Promise<'granted' | 'denied'> };

/** iPhone : l'autorisation ne peut être demandée que pendant un appui sur un bouton. */
export async function askMotion(): Promise<void> {
  if (typeof DeviceMotionEvent === 'undefined') return;
  await (DeviceMotionEvent as unknown as MotionCtor).requestPermission?.().catch(() => undefined);
}

const deg = (rad: number) => (rad * 180) / Math.PI;

/** Direction de la gravité → inclinaison. Le signe des axes change entre iPhone et Android, pas la taille de l'angle. */
export function tiltOf(g: { x: number; y: number; z: number }): Tilt | null {
  const size = Math.hypot(g.x, g.y, g.z);
  if (size < 5) return null; // chute ou capteur muet
  const side = Math.abs(deg(Math.atan2(g.x, g.y))) % 90;
  // tenu en hauteur ou en largeur, les deux conviennent
  return { pitch: Math.abs(deg(Math.asin(g.z / size))), roll: Math.min(side, 90 - side) };
}

/** Suit l'inclinaison, un peu lissée. Ne dit rien si l'appareil n'a pas de capteur ou si l'accès est refusé. */
export function watchTilt(onChange: (tilt: Tilt) => void): () => void {
  let soft: { x: number; y: number; z: number } | null = null;
  const listen = (e: DeviceMotionEvent) => {
    const { x, y, z } = e.accelerationIncludingGravity ?? {};
    if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return;
    soft = soft ? { x: soft.x + (x - soft.x) * 0.15, y: soft.y + (y - soft.y) * 0.15, z: soft.z + (z - soft.z) * 0.15 } : { x, y, z };
    const tilt = tiltOf(soft);
    if (tilt) onChange(tilt);
  };
  window.addEventListener('devicemotion', listen);
  return () => window.removeEventListener('devicemotion', listen);
}
