import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openInSafari, shouldOpenSafari } from '@/lib/install';

/** Sur iPhone hors de Safari : prévient qu'il faut installer l'app depuis Safari. Rien ailleurs. */
export function SafariNotice({ onHide }: { onHide?: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [show] = useState(shouldOpenSafari);
  if (!show) return null;
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={styles.text}>
        <Text variant="heading">{t('install.title')}</Text>
        <Text variant="label" tone="ink2">
          {t('install.body')}
        </Text>
      </View>
      <View>
        <Button variant="secondary" label={t('install.open')} onPress={openInSafari} />
        {onHide ? <Button variant="ghost" label={t('install.hide')} onPress={onHide} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, padding: 20, gap: Spacing.three },
  text: { gap: Spacing.two },
});
