import { Platform, Share } from 'react-native';

type ShareResult = 'shared' | 'copied' | 'cancel' | 'error';

/** Partage un texte (Messages, Notes…) ; le copie si l'appareil ne sait pas partager. */
export const shareText = (text: string) => share({ text }, text);

/** Partage un lien seul : c'est ce qui permet aux messageries d'afficher son aperçu. */
export const shareLink = (url: string) => share({ url }, url);

async function share(data: ShareData, text: string): Promise<ShareResult> {
  if (Platform.OS !== 'web') {
    await Share.share({ message: text });
    return 'shared';
  }
  if (navigator.share) {
    try {
      await navigator.share(data);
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
