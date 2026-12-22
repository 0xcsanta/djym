import { useRouter, type Href } from 'expo-router';

/** Retour à l'écran précédent, ou vers `fallback` si la page a été ouverte directement (lien, rechargement). */
export function useBack(fallback: Href = '/') {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace(fallback));
}
