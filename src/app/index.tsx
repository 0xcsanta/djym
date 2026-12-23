import { Redirect } from 'expo-router';

/** L'app s'ouvre sur les séances (adresse de départ de la PWA, retours vers « / »). */
export default function Index() {
  return <Redirect href="/train" />;
}
