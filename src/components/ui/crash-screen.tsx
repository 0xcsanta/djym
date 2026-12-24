import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { BASE_URL } from '@/constants/base-url';
import { MaxContentWidth, PagePadding, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isMissingFile, reloadIfMissing } from '@/lib/crash';

/** Affiché à la place d'un écran vide quand une page plante. Un fichier disparu recharge l'app sans rien demander. */
export function CrashScreen({ error, retry }: ErrorBoundaryProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  // rien à l'écran tant qu'on ne sait pas si l'app se recharge toute seule
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setShown(true), reloadIfMissing(error) ? 5000 : 0);
    return () => clearTimeout(id);
  }, [error]);

  const again = () => {
    if (Platform.OS === 'web') window.location.assign(`${BASE_URL}/`);
    else void retry();
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {shown ? (
        <View style={styles.inner}>
          <Text variant="display" accessibilityRole="header">
            {t('crash.title')}
          </Text>
          <Text tone="ink2">{t(isMissingFile(error) ? 'crash.offline' : 'crash.body')}</Text>
          <Button label={t('crash.reload')} onPress={again} />
          <Text variant="caption" tone="ink2" numberOfLines={3}>
            {error.message}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', paddingHorizontal: PagePadding },
  inner: { gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
});
