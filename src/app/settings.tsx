import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Row, Rows, Switch } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, THEME_NAMES, Themes } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { supportedLanguages, type Language } from '@/i18n';
import { useAuth } from '@/lib/auth-context';
import { usePrefs } from '@/lib/prefs';
import { setLanguage } from '@/lib/profile';

/** Réglages de l'app : couleurs, langue, propositions avant et après la séance. */
export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const back = useBack('/profile');
  const userId = useAuth().session?.user.id;
  const currentTheme = usePrefs((s) => s.theme);
  const warmup = usePrefs((s) => s.warmupPrompt);
  const stretch = usePrefs((s) => s.stretchPrompt);
  const lang: Language = i18n.language.startsWith('fr') ? 'fr' : 'en';

  return (
    <Page title={t('settings.title')} onBack={back}>
      <View style={styles.themes} accessibilityRole="radiogroup" accessibilityLabel={t('profile.theme')}>
        {THEME_NAMES.map((name) => {
          const c = Themes[name];
          const on = currentTheme === name;
          return (
            <Pressable
              key={name}
              onPress={() => usePrefs.getState().setTheme(name)}
              accessibilityRole="radio"
              aria-checked={on}
              style={[styles.theme, { backgroundColor: c.surface, borderColor: on ? c.primary : theme.line }]}>
              <View style={[styles.swatch, { backgroundColor: c.primary }]} />
              <Text variant="label" style={[styles.themeName, { color: c.ink }]}>
                {t(`profile.themes.${name}`)}
              </Text>
              {on ? <Ionicons name="checkmark" size={20} color={c.accentText} /> : null}
            </Pressable>
          );
        })}
      </View>

      <Rows title={t('profile.language')}>
        {supportedLanguages.map((l) => (
          <Row
            key={l}
            role="radio"
            checked={lang === l}
            label={t(`profile.languages.${l}`)}
            trailing={lang === l ? <Ionicons name="checkmark" size={22} color={theme.accentText} /> : null}
            onPress={() => void setLanguage(userId, l)}
          />
        ))}
      </Rows>

      <Rows title={t('settings.workouts')}>
        <Row
          role="switch"
          checked={warmup}
          label={t('coach.settings.warmup')}
          trailing={<Switch on={warmup} />}
          onPress={() => usePrefs.getState().setPrompt('warmupPrompt', !warmup)}
        />
        <Row
          role="switch"
          checked={stretch}
          label={t('coach.settings.stretch')}
          trailing={<Switch on={stretch} />}
          onPress={() => usePrefs.getState().setPrompt('stretchPrompt', !stretch)}
        />
      </Rows>
    </Page>
  );
}

const styles = StyleSheet.create({
  themes: { flexDirection: 'row', gap: 12 },
  theme: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingHorizontal: 14, borderWidth: 2, borderRadius: Radius.lg },
  swatch: { width: 22, height: 22, borderRadius: 11 },
  themeName: { flex: 1, fontFamily: Fonts.semibold, paddingVertical: Spacing.two },
});
