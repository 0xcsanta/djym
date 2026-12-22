import { Platform, Share } from 'react-native';

/** Partage un texte (Messages, Notes…) ; le copie si l'appareil ne sait pas partager. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'cancel' | 'error'> {
  if (Platform.OS !== 'web') {
    await Share.share({ message: text });
    return 'shared';
  }
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return 'cancel';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'error';
  }
}
