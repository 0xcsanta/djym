import { Redirect } from 'expo-router';

/** Retour de Google sur mobile : la session est déjà créée par src/lib/oauth.ts. */
export default function AuthCallback() {
  return <Redirect href="/" />;
}
