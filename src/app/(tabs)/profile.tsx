import Ionicons from '@expo/vector-icons/Ionicons';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, THEME_NAMES, Themes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { usePrefs } from '@/lib/prefs';
import { supabase } from '@/lib/supabase';

const CREDITS = [
  { key: 'data', url: 'https://github.com/yuhonas/free-exercise-db' },
  { key: 'illustrations', url: 'https://github.com/everkinetic/data' },
  { key: 'fonts', url: 'https://github.com/Omnibus-Type/Archivo' },
  { key: 'code', url: 'https://github.com/0xcsanta/djym' },
] as const;

export default function ProfileScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { session } = useAuth();
  const current = usePrefs((s) => s.theme);
  return (
    <PlaceholderScreen section="profile">
      <View style={styles.account}>
        <Text tone="ink2">{session?.user.email}</Text>
        <Button variant="secondary" label={t('auth.signOut')} onPress={() => supabase.auth.signOut()} />
      </View>

      <View style={styles.section}>
        <Text variant="heading" accessibilityRole="header">
          {t('profile.theme')}
        </Text>
        <View style={styles.themes} accessibilityRole="radiogroup">
          {THEME_NAMES.map((name) => {
            const c = Themes[name];
            const on = current === name;
            return (
              <Pressable
                key={name}
                onPress={() => usePrefs.getState().setTheme(name)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={t(`profile.themes.${name}`)}
                style={[styles.themeCard, { backgroundColor: c.bg, borderColor: on ? c.primary : theme.line }]}>
                <View style={[styles.swatchBar, { backgroundColor: c.surface2 }]}>
                  <View style={[styles.swatchFill, { backgroundColor: c.primary }]} />
                </View>
                <View style={[styles.swatchBtn, { backgroundColor: c.primary }]}>
                  <Text variant="caption" style={{ color: c.onPrimary, fontFamily: Fonts.bold }}>
                    djym
                  </Text>
                </View>
                <View style={styles.themeFoot}>
                  <Text variant="label" style={{ color: c.ink, fontFamily: Fonts.semibold }}>
                    {t(`profile.themes.${name}`)}
                  </Text>
                  {on ? <Ionicons name="checkmark-circle" size={20} color={c.primary} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.credits, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Text variant="heading" accessibilityRole="header">
          {t('credits.title')}
        </Text>
        {CREDITS.map((c) => (
          <Pressable key={c.key} onPress={() => Linking.openURL(c.url)} accessibilityRole="link">
            <Text variant="caption" tone="ink2">
              {t(`credits.${c.key}`)}{' '}
              <Text variant="caption" tone="accentText">
                {c.url.replace('https://', '')}
              </Text>
            </Text>
          </Pressable>
        ))}
      </View>
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  account: { gap: Spacing.three, marginTop: Spacing.four },
  section: { gap: Spacing.two, marginTop: Spacing.five },
  themes: { flexDirection: 'row', gap: Spacing.three },
  themeCard: { flex: 1, borderWidth: 2, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
  swatchBar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  swatchFill: { width: '65%', height: '100%', borderRadius: 4 },
  swatchBtn: { height: 30, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  themeFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 22 },
  credits: { gap: Spacing.three, marginTop: Spacing.five, padding: Spacing.three, borderRadius: Radius.lg, borderWidth: 1 },
});
