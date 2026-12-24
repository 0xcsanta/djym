import { Platform } from 'react-native';

/** Dossier de l'app sur le site : « /app » en ligne (experiments.baseUrl dans app.json), rien avec npm run web. */
export const BASE_URL = Platform.OS === 'web' && !__DEV__ ? (process.env.EXPO_BASE_URL ?? '') : '';
