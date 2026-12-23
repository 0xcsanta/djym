/** Consignes lues à voix haute par le navigateur (à 3 m, on ne lit pas l'écran). Sans effet si la voix n'existe pas. */
const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

export const canSpeak = () => !!synth();

/** iPhone : la première parole doit partir d'un appui sur un bouton. */
export function primeVoice() {
  const s = synth();
  if (!s) return;
  const silent = new SpeechSynthesisUtterance(' ');
  silent.volume = 0;
  s.speak(silent);
}

export function say(text: string, language: string) {
  const s = synth();
  if (!s) return;
  s.cancel(); // la dernière consigne remplace la précédente
  const words = new SpeechSynthesisUtterance(text);
  words.lang = language === 'fr' ? 'fr-FR' : 'en-GB';
  // une voix installée sur l'appareil : rien ne part sur internet
  words.voice = s.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(language)) ?? null;
  s.speak(words);
}

export const hush = () => synth()?.cancel();
