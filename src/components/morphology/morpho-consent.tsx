import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Checkbox } from '@/components/ui/checkbox';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/hooks/use-theme';

/** Une ligne « icône + texte ». */
export function Point({ icon, text }: { icon: ComponentProps<typeof Ionicons>['name']; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.point}>
      <Ionicons name={icon} size={20} color={theme.accentText} style={styles.pointIcon} />
      <Text tone="ink2" style={styles.flex}>
        {text}
      </Text>
    </View>
  );
}

/** Ce que devient la photo, puis l'accord explicite (RGPD art. 9), jamais coché d'avance. */
export function MorphoConsent({ agreed, missing, onChange }: { agreed: boolean; missing: boolean; onChange: (v: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <View style={styles.points}>
        <Point icon="phone-portrait-outline" text={t('morpho.intro.points.private')} />
        <Point icon="lock-closed-outline" text={t('morpho.intro.points.stored')} />
        <Point icon="create-outline" text={t('morpho.intro.points.control')} />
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
  flex: { flex: 1 },
  points: { gap: 12 },
  point: { flexDirection: 'row', gap: 12 },
  pointIcon: { marginTop: 1 },
});
