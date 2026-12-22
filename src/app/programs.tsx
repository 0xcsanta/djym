import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { useBack } from '@/hooks/use-back';
import { pick, PROGRAMS } from '@/lib/programs';

/** Programmes tout faits, rangés par lieu : en salle, puis à la maison. */
export default function ProgramsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const back = useBack('/train');
  return (
    <Page title={t('programs.title')} onBack={back}>
      {(['gym', 'home'] as const).map((place) => (
        <Rows key={place} title={t(`programs.place.${place}`)}>
          {PROGRAMS.filter((p) => (p.goal === 'home') === (place === 'home')).map((p) => (
            <Row
              key={p.id}
              label={pick(p.name, i18n.language)}
              hint={[t('programs.days', { count: p.days }), t(`programs.level.${p.level}`).toLowerCase(), t('programs.minutes', { count: p.minutes })].join(', ')}
              onPress={() => router.push({ pathname: '/program/[id]', params: { id: p.id } })}
            />
          ))}
        </Rows>
      ))}
    </Page>
  );
}
