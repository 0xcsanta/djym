import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Checkbox } from '@/components/ui/checkbox';
import { Text } from '@/components/ui/text';

/** Ce que devient la photo, puis l'accord explicite (RGPD art. 9), jamais coché d'avance. */
export function MorphoConsent({ agreed, missing, onChange }: { agreed: boolean; missing: boolean; onChange: (v: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <View style={styles.points}>
        {(['private', 'stored', 'control'] as const).map((k) => (
          <Text key={k} tone="ink2">
            {t(`morpho.intro.points.${k}`)}
          </Text>
        ))}
      </View>
      <Checkbox checked={agreed} onChange={onChange} error={missing} accessibilityLabel={t('morpho.intro.consent')}>
        <Text variant="label" tone={missing ? 'danger' : 'ink'}>
          {t('morpho.intro.consent')}
        </Text>
      </Checkbox>
      {missing ? (
        <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
          {t('morpho.intro.consentNeeded')}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  points: { gap: 8 },
});
