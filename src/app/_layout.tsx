import i18n from '@/i18n';

import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CrashScreen } from '@/components/ui/crash-screen';
import { DarkStatusBar } from '@/components/ui/dark-status-bar';
import { isIosStandalone, WebSafeAreaFix } from '@/components/ui/web-safe-area';
import { RestAlarm } from '@/components/workout/rest-alarm';
import { WorkoutWatch } from '@/components/workout/workout-watch';
import { FontFiles } from '@/constants/theme';
import { useIsLight, useTheme } from '@/hooks/use-theme';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import { countInviteOpen } from '@/lib/invite';
import { usePrefs } from '@/lib/prefs';

SplashScreen.preventAutoHideAsync();

/** Une page qui plante laisse la place à cet écran, au lieu de tout vider. */
export { CrashScreen as ErrorBoundary };

export default function RootLayout() {
  const [fontsLoaded] = useFonts(FontFiles);
  return (
    <GestureHandlerRootView style={styles.root}>
      <AuthProvider>
        <WebSafeAreaFix>
          <RootNavigator fontsLoaded={fontsLoaded} />
        </WebSafeAreaFix>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const theme = useTheme();
  const light = useIsLight();
  const { session, isLoading, isRecovering } = useAuth();
  const prefsReady = usePrefsHydrated();
  const ready = fontsLoaded && !isLoading && prefsReady;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  useEffect(countInviteOpen, []);

  // langue choisie dans le profil (sinon celle du téléphone)
  useEffect(() => {
    const lang = usePrefs.getState().language;
    if (prefsReady && lang && i18n.language !== lang) void i18n.changeLanguage(lang);
  }, [prefsReady]);

  // web : le fond de la page suit le thème (bande sous l'app et barre d'état de la PWA sur iPhone)
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.style.backgroundColor = theme.bg;
    document.body.style.backgroundColor = theme.bg;
    // cases, clavier et barres de défilement du navigateur
    document.documentElement.style.colorScheme = light ? 'light' : 'dark';
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', theme.bg));
  }, [theme.bg, light]);

  if (!ready) return null;

  const navTheme = {
    ...(light ? DefaultTheme : DarkTheme),
    colors: { ...(light ? DefaultTheme : DarkTheme).colors, background: theme.bg, card: theme.surface, text: theme.ink, border: theme.line },
  };
  const signedIn = !!session && !isRecovering;

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={light ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={signedIn} redirectTo="(auth)">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="routine/[id]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="exercise/[id]" />
          <Stack.Screen name="workout-log/[id]" />
          <Stack.Screen name="exercise/edit" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="body" />
          <Stack.Screen name="program/[id]" />
          <Stack.Screen name="workout" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="workout-summary" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="supplements" />
          <Stack.Screen name="morphology" />
          <Stack.Screen name="guided" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="techniques" />
          <Stack.Screen name="custom-session" />
          <Stack.Screen name="recipe" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="meal-plan" />
          <Stack.Screen name="shopping-list" />
          <Stack.Screen name="import-history" />
          <Stack.Screen name="report" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="account" />
          <Stack.Screen name="about" />
          <Stack.Screen name="plan" />
          <Stack.Screen name="programs" />
          <Stack.Screen name="exercises" />
          <Stack.Screen name="muscles" />
          <Stack.Screen name="history" />
          <Stack.Screen name="fasting" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo="(tabs)">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Screen name="auth-callback" />
        <Stack.Screen name="privacy" />
        <Stack.Screen name="legal" />
        <Stack.Screen name="terms" />
        <Stack.Screen name="admin" />
      </Stack>
      {light && isIosStandalone() ? null : <StatusBarShield color={theme.bg} />}
      <DarkStatusBar />
      {signedIn ? <RestAlarm /> : null}
      {signedIn ? <WorkoutWatch /> : null}
    </ThemeProvider>
  );
}

/**
 * Bandeau plein derrière l'heure et la batterie : ce qui défile passe dessous au lieu d'apparaître
 * sous les icônes de l'iPhone. Tout l'écran commence donc sous la barre d'état.
 */
function StatusBarShield({ color }: { color: string }) {
  const { top } = useSafeAreaInsets();
  if (!top) return null;
  const height = top + SHIELD_FADE;
  return (
    <View pointerEvents="none" style={[styles.shield, { height }]}>
      {/* plein sous l'heure, puis un fondu court : pas de cassure nette quand le contenu passe dessous */}
      <Svg width="100%" height={height}>
        <Defs>
          <LinearGradient id="shield" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={1} />
            <Stop offset={top / height} stopColor={color} stopOpacity={1} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={height} fill="url(#shield)" />
      </Svg>
    </View>
  );
}

const SHIELD_FADE = 14;

const styles = StyleSheet.create({
  root: { flex: 1 },
  shield: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1000 },
});

/** Attend la lecture des réglages (thème) pour ne pas afficher un thème puis l'autre. */
function usePrefsHydrated() {
  return useSyncExternalStore(
    (cb) => usePrefs.persist.onFinishHydration(cb),
    () => usePrefs.persist.hasHydrated(),
    () => true,
  );
}
