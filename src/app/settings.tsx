import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SettingsArt } from '@/components/profile/settings-art';
import { WeeklyPushRow } from '@/components/profile/weekly-push-row';
import { GymArt } from '@/components/ui/gym-art';
import { Row, Rows, Switch } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Tile, Tiles } from '@/components/ui/tiles';
import { Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { supportedLanguages, type Language } from '@/i18n';
import { useAuth } from '@/lib/auth-context';
import { THEME_MODES, usePrefs } from '@/lib/prefs';
import { setLanguage, setWeightUnit } from '@/lib/profile';
import { WEIGHT_UNITS } from '@/lib/units';

/** Réglages de l'app : thème, langue, unités, propositions avant et après la séance, notification du lundi. */
export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const back = useBack('/profile');
  const userId = useAuth().session?.user.id;
  const warmup = usePrefs((s) => s.warmupPrompt);
  const stretch = usePrefs((s) => s.stretchPrompt);
  const mode = usePrefs((s) => s.themeMode);
  const unit = usePrefs((s) => s.weightUnit);
  const muted = usePrefs((s) => Object.keys(s.skipDelete).length > 0);
  const lang: Language = i18n.language.startsWith('fr') ? 'fr' : 'en';

  return (
    <Page title={t('settings.title')} onBack={back}>
      <Tiles title={t('settings.theme')}>
        {THEME_MODES.map((m) => (
          <Tile
            key={m}
            role="radio"
            selected={mode === m}
            label={t(`settings.themes.${m}`)}
            figure={<SettingsArt name={m} />}
            onPress={() => usePrefs.getState().setThemeMode(m)}
          />
        ))}
      </Tiles>
      <Text variant="caption" tone="ink2" style={styles.hint}>
        {t('settings.themeHint')}
      </Text>

      <Tiles title={t('profile.language')} pair>
        {supportedLanguages.map((l) => (
          <Tile
            key={l}
            half
            role="radio"
            selected={lang === l}
            label={t(`profile.languages.${l}`)}
            figure={<SettingsArt name={l} />}
            onPress={() => void setLanguage(userId, l)}
          />
        ))}
      </Tiles>

      <Tiles title={t('settings.unit')} pair>
        {WEIGHT_UNITS.map((u) => (
          <Tile
            key={u}
            half
            role="radio"
            selected={unit === u}
            label={t(`settings.units.${u}`)}
            figure={<SettingsArt name={u} />}
            onPress={() => void setWeightUnit(userId, u)}
          />
        ))}
      </Tiles>

      <Rows card title={t('settings.workouts')}>
        <Row
          role="switch"
          checked={warmup}
          leading={<GymArt name="warmup" size={34} />}
          label={t('coach.settings.warmup')}
          trailing={<Switch on={warmup} />}
          onPress={() => usePrefs.getState().setPrompt('warmupPrompt', !warmup)}
        />
        <Row
          role="switch"
          checked={stretch}
          leading={<GymArt name="stretch" size={34} />}
          label={t('coach.settings.stretch')}
          trailing={<Switch on={stretch} />}
          onPress={() => usePrefs.getState().setPrompt('stretchPrompt', !stretch)}
        />
      </Rows>

      <WeeklyPushRow userId={userId} />

      {muted ? (
        <Rows card>
          <Row
            leading={<SettingsArt name="restore" size={34} />}
            label={t('swipe.restore')}
            hint={t('swipe.restoreHint')}
            trailing={null}
            onPress={() => usePrefs.getState().resetDelete()}
          />
        </Rows>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: -Spacing.two },
});
