import type { Href } from 'expo-router';
import type { ReactNode } from 'react';

import { Page } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { useBack } from '@/hooks/use-back';

type Props = { title: string; intro?: string; footer?: ReactNode; right?: ReactNode; fallback?: Href; children?: ReactNode };

/** Page secondaire simple : retour, titre, une phrase si elle est utile, contenu et pied fixe éventuel. */
export function CoachScreen({ title, intro, footer, right, fallback = '/train', children }: Props) {
  const back = useBack(fallback);
  return (
    <Page title={title} onBack={back} footer={footer} right={right}>
      {intro ? <Text tone="ink2">{intro}</Text> : null}
      {children}
    </Page>
  );
}
