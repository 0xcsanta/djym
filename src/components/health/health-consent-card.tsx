import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAccount } from '@/lib/account';

/**
 * Demande de consentement aux données de santé (RGPD art. 9) : explique clairement ce qui est
 * enregistré et comment retirer son accord, avant toute saisie de mensurations ou de compléments.
 */
export function HealthConsentCard({ userId, compact }: { userId: string | undefined; compact?: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const accept = async () => {
    if (!userId) return;
    setBusy(true);
    setError(false);
    const ok = await useAccount.getState().update(userId, { healthConsentAt: new Date().toISOString() });
    setBusy(false);
    if (!ok) setError(true);
  };

  return (
    <GlassCard style={styles.card}>
      <View style={styles.head}>
        <Ionicons name="shield-checkmark-outline" size={24} color={theme.accentText} />
        <Text variant="heading" style={styles.flex}>
          {t('consent.title')}
        </Text>
      </View>
      <Text tone="ink2">{t('consent.intro')}</Text>
      {compact
        ? null
        : (['what', 'why', 'where', 'withdrawInfo'] as const).map((k) => (
            <View key={k} style={styles.row}>
              <Ionicons name="checkmark-circle" size={18} color={theme.accentText} />
              <Text tone="ink2" style={styles.flex}>
                {t(`consent.${k}`)}
              </Text>
            </View>
          ))}
      {error ? (
        <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
          {t('consent.error')}
        </Text>
      ) : null}
      <Button label={t('consent.accept')} onPress={accept} loading={busy} />
      <Button variant="ghost" label={t('consent.readPolicy')} onPress={() => router.push('/privacy')} />
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.two, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
});
