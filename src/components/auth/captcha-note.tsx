import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { captchaOn } from '@/lib/captcha';

/** Prévient avant que Cloudflare reçoive quoi que ce soit : la vérification ne se charge qu'en touchant un bouton. */
export function CaptchaNote() {
  const { t } = useTranslation();
  if (!captchaOn) return null;
  return (
    <Text variant="caption" tone="ink2" style={styles.note}>
      {t('auth.captchaNote')}{' '}
      <Text variant="caption" tone="ink2" style={styles.link} onPress={() => router.push('/privacy')} accessibilityRole="link">
        {t('auth.captchaMore')}
      </Text>
    </Text>
  );
}

const styles = StyleSheet.create({ note: { textAlign: 'center' }, link: { textDecorationLine: 'underline' } });
