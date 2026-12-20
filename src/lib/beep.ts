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

/** Trois bips courts. */
export function playBeep() {
  if (!ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime;
  for (let i = 0; i < 3; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = i === 2 ? 1320 : 880;
    const start = t0 + i * 0.22;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.18);
  }
}
