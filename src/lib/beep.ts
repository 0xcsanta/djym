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
  // iOS met aussi le son en « interrupted » après un appel ou un verrouillage : il faut le relancer dans tous les cas
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
}

/** Un son qui n'a pas pu partir tout de suite : au-delà, il arriverait trop tard. */
const PATIENCE_MS = 1500;

/** Joue si le son est actif ; sinon tente de le réactiver d'abord (retour d'un verrouillage, d'un appel). */
function whenRunning(play: (c: AudioCtx) => void) {
  const c = ctx;
  if (!c) return;
  if (c.state === 'running') return play(c);
  const asked = Date.now();
  c.resume()
    .then(() => {
      if (c.state === 'running' && Date.now() - asked < PATIENCE_MS) play(c);
    })
    .catch(() => {});
}

/** Trois bips courts (changement d'étape d'une séance guidée). */
export function playBeep() {
  whenRunning((c) => {
    for (let i = 0; i < 3; i++) {
      const start = c.currentTime + i * 0.22;
      tone(c, { type: 'sine', frequency: i === 2 ? 1320 : 880, volume: 0.35, start, hold: 0, end: 0.16 });
    }
  });
}

/**
 * Partiels d'une cloche de ring : hauteur (× la note), force et durée de résonance en secondes. Ils ne sont pas
 * des multiples entiers, c'est ce qui donne le son de métal ; les aigus s'éteignent en premier.
 */
const BELL = [
  [0.5, 0.35, 2.6],
  [1, 1, 2.4],
  [1.006, 0.7, 2.2],
  [1.52, 0.45, 1.5],
  [2.01, 0.8, 1.3],
  [2.74, 0.6, 0.9],
  [3.76, 0.5, 0.55],
  [5.12, 0.35, 0.3],
  [6.9, 0.25, 0.15],
] as const;
const BELL_NOTE = 830;
/** trois coups, comme à la fin d'un round ; le dernier résonne */
const STRIKES = [0, 0.32, 0.64];

/**
 * Fin du repos : la cloche d'un combat. Doit s'entendre dans une salle bruyante, avec de la musique : le son est
 * poussé puis arrondi (tanh), ce qui le garde presque au volume maximum sans grésiller.
 */
export function playRestEnd() {
  whenRunning(bell);
}

function bell(c: AudioCtx) {
  const drive = c.createGain();
  drive.gain.value = 0.9;
  const soft = c.createWaveShaper();
  soft.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.97 * Math.tanh(((i - 512) / 512) * 3));
  drive.connect(soft).connect(c.destination);
  STRIKES.forEach((at, n) => {
    const start = c.currentTime + at;
    const last = n === STRIKES.length - 1;
    for (const [ratio, volume, ring] of BELL) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      // le marteau étouffe un peu la cloche quand il retape
      const end = start + (last ? ring : Math.min(ring, 0.5));
      osc.frequency.value = BELL_NOTE * ratio;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0005, end);
      osc.connect(gain).connect(drive);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  });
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
