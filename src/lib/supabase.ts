import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Supabase non configuré : crée un fichier .env avec EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (voir README).',
  );
}

/**
 * Téléphone hors ligne : on s'arrête tout de suite. Sinon supabase-js réessaie 3 fois (7 secondes d'attente)
 * avant de dire qu'il n'y a pas de réseau. Une erreur nommée « AbortError » n'est jamais réessayée.
 */
const fetchOnce: typeof fetch = async (input, init) => {
  try {
    return await fetch(input, init);
  } catch (e) {
    if (Platform.OS === 'web' && navigator.onLine === false) throw Object.assign(new Error('offline'), { name: 'AbortError' });
    throw e;
  }
};

export const supabase = createClient(supabaseUrl, supabaseKey, {
  global: { fetch: fetchOnce },
  auth: {
    // AsyncStorage garde la session : localStorage sur le web, stockage natif sur iPhone/Android.
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Sur le web, Google renvoie un code dans l'URL : supabase-js l'échange tout seul.
    detectSessionInUrl: Platform.OS === 'web',
    // PKCE : le code renvoyé par Google ne sert à rien sans un secret resté sur l'appareil.
    flowType: 'pkce',
  },
});

// Sur mobile, on ne rafraîchit la session que quand l'app est au premier plan.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
