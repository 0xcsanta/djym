import { Redirect } from 'expo-router';

/** Ancienne adresse de l'inscription, qui se fait maintenant sur le même écran que la connexion. */
export default function SignUpScreen() {
  return <Redirect href="/sign-in" />;
}
