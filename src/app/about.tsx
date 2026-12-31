import { useRouter } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';

const CREDITS = [
  { key: 'data', url: 'https://github.com/yuhonas/free-exercise-db' },
  { key: 'art', url: 'https://github.com/0xcsanta/djym/tree/main/tools/illustrations' },
  { key: 'illustrations', url: 'https://github.com/everkinetic/data' },
  { key: 'muscles', url: 'https://github.com/HichamELBSI/react-native-body-highlighter' },
  { key: 'fonts', url: 'https://github.com/Omnibus-Type/Archivo' },
  { key: 'code', url: 'https://github.com/0xcsanta/djym' },
  { key: 'ciqual', url: 'https://ciqual.anses.fr' },
  { key: 'photos', url: 'https://commons.wikimedia.org' },
  { key: 'off', url: 'https://world.openfoodfacts.org' },
  { key: 'mediapipe', url: 'https://github.com/google-ai-edge/mediapipe' },
  { key: 'zxing', url: 'https://github.com/Sec-ant/zxing-wasm' },
  { key: 'body3d', url: 'https://github.com/makehumancommunity/makehuman' },
  { key: 'three', url: 'https://github.com/mrdoob/three.js' },
  { key: 'ansur', url: 'https://www.openlab.psu.edu/ansur2/' },
] as const;

/** À propos : textes légaux, code source et licences de ce que djym utilise. */
export default function AboutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const back = useBack('/profile');
  return (
    <Page title={t('about.title')} onBack={back}>
      <Rows card>
        <Row icon="document-text-outline" label={t('legal.termsTitle')} onPress={() => router.push('/terms')} />
        <Row icon="lock-closed-outline" label={t('profile.privacy')} onPress={() => router.push('/privacy')} />
        <Row icon="business-outline" label={t('legal.mentions')} onPress={() => router.push('/legal')} />
      </Rows>
      <View style={styles.credits}>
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
    </Page>
  );
}

const styles = StyleSheet.create({
  credits: { gap: 12, marginTop: Spacing.two },
});
