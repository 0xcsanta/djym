import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';

import { WeeklyPushRow } from '@/components/profile/weekly-push-row';
import { Row, Rows, Switch } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { supportedLanguages, type Language } from '@/i18n';
import { useAuth } from '@/lib/auth-context';
import { THEME_MODES, usePrefs } from '@/lib/prefs';
import { setLanguage, setWeightUnit } from '@/lib/profile';
import { WEIGHT_UNITS } from '@/lib/units';

/** Réglages de l'app : langue, thème, unités, propositions avant et après la séance, notification du lundi. */
export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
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

      <Rows title={t('settings.theme')}>
        {THEME_MODES.map((m) => (
          <Row
            key={m}
            role="radio"
            checked={mode === m}
            label={t(`settings.themes.${m}`)}
            hint={m === 'auto' ? t('settings.themeHint') : undefined}
            trailing={mode === m ? <Ionicons name="checkmark" size={22} color={theme.accentText} /> : null}
            onPress={() => usePrefs.getState().setThemeMode(m)}
          />
        ))}
      </Rows>

      <Rows title={t('settings.unit')}>
        {WEIGHT_UNITS.map((u) => (
          <Row
            key={u}
            role="radio"
            checked={unit === u}
            label={t(`settings.units.${u}`)}
            trailing={unit === u ? <Ionicons name="checkmark" size={22} color={theme.accentText} /> : null}
            onPress={() => void setWeightUnit(userId, u)}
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

      {muted ? (
        <Rows>
          <Row label={t('swipe.restore')} hint={t('swipe.restoreHint')} trailing={null} onPress={() => usePrefs.getState().resetDelete()} />
        </Rows>
      ) : null}

      <WeeklyPushRow userId={userId} />
    </Page>
  );
}
