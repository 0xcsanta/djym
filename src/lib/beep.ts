/**
 * Petit signal sonore de fin de repos. Sur le web, iOS n'autorise le son qu'après un geste :
 * on prépare le son quand l'utilisateur valide une série (`primeBeep`), puis on le joue
 * quand le repos se termine. Sur l'app native, la vibration suffit.
 */
import { Platform } from 'react-native';

type AudioCtx = AudioContext;
let ctx: AudioCtx | null = null;

export function primeBeep() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
}

/** Trois bips courts (changement d'étape d'une séance guidée). */
export function playBeep() {
  if (!ctx || ctx.state !== 'running') return;
  for (let i = 0; i < 3; i++) {
    const start = ctx.currentTime + i * 0.22;
    tone(ctx, { type: 'sine', frequency: i === 2 ? 1320 : 880, volume: 0.35, start, hold: 0, end: 0.16 });
  }
}

/**
 * Fin du repos : doit s'entendre dans une salle bruyante, avec de la musique. Presque au volume maximum,
 * et en onde carrée : plus perçante, elle ressort mieux sur le petit haut-parleur d'un téléphone.
 */
export function playRestEnd() {
  if (!ctx || ctx.state !== 'running') return;
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 3; i++) {
      const start = ctx.currentTime + round * 0.95 + i * 0.24;
      tone(ctx, { type: 'square', frequency: i === 2 ? 1568 : 1047, volume: 0.9, start, hold: i === 2 ? 0.28 : 0.15, end: i === 2 ? 0.34 : 0.19 });
    }
  }
}

type Tone = { type: OscillatorType; frequency: number; volume: number; start: number; hold: number; end: number };

/** Une note : montée rapide, plein volume pendant `hold`, puis descente jusqu'à `end` (sans clic). */
function tone(c: AudioCtx, { type, frequency, volume, start, hold, end }: Tone) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  if (hold > 0.02) gain.gain.setValueAtTime(volume, start + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + end);
  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + end + 0.02);
}
