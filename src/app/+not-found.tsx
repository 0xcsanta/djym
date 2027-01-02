import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';

/** Adresse qui n'existe pas (lien abîmé, page supprimée). */
export default function NotFoundScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Page title={t('notFound.title')}>
      <Text tone="ink2">{t('notFound.body')}</Text>
      <Button label={t('notFound.home')} onPress={() => router.replace('/')} />
    </Page>
  );
}
