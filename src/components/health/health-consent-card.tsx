import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/surface';
import { Text } from '@/components/ui/text';
import { useAccount } from '@/lib/account';

/**
 * Demande de consentement aux données de santé (RGPD art. 9) : explique clairement ce qui est
 * enregistré et comment retirer son accord, avant toute saisie de mensurations ou de compléments.
 */
export function HealthConsentCard({ userId, compact, onAccepted }: { userId: string | undefined; compact?: boolean; onAccepted?: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const accept = async () => {
    if (!userId) return;
    setBusy(true);
    setError(false);
    const ok = await useAccount.getState().update(userId, { healthConsentAt: new Date().toISOString() });
    setBusy(false);
    if (ok) onAccepted?.();
    else setError(true);
  };

  return (
    <Card>
      <Text variant="heading" accessibilityRole="header">
        {t('consent.title')}
      </Text>
      <Text tone="ink2">{t('consent.intro')}</Text>
      {compact
        ? null
        : (['what', 'why', 'where', 'withdrawInfo'] as const).map((k) => (
            <Text key={k} tone="ink2">
              {t(`consent.${k}`)}
            </Text>
          ))}
      {error ? (
        <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
          {t('consent.error')}
        </Text>
      ) : null}
      <Button label={t('consent.accept')} onPress={accept} loading={busy} />
      <Button variant="ghost" label={t('consent.readPolicy')} onPress={() => router.push('/privacy')} />
    </Card>
  );
}
