import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { GymArt, type GymArtName } from '@/components/ui/gym-art';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { useBack } from '@/hooks/use-back';
import { pick, programMinutes, PROGRAMS } from '@/lib/programs';

/** dessin de chaque programme ; sans dessin : le livre */
const ART: Record<string, GymArtName> = {
  ppl: 'exercises',
  upper_lower: 'cycle',
  full_body: 'gym',
  strength_5x5: 'strength',
  pplul: 'volume',
  glutes: 'target',
  home: 'home',
  home_plus: 'custom',
  home_bands: 'warmup',
  home_split: 'bodyweight',
  home_express: 'time',
};

/** Programmes tout faits, rangés par lieu : en salle, puis à la maison. */
export default function ProgramsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const back = useBack('/train');
  return (
    <Page title={t('programs.title')} onBack={back}>
      {(['gym', 'home'] as const).map((place) => (
        <Rows card key={place} title={t(`programs.place.${place}`)}>
          {PROGRAMS.filter((p) => (p.goal === 'home') === (place === 'home')).map((p) => (
            <Row
              key={p.id}
              leading={<GymArt name={ART[p.id] ?? 'programs'} size={36} />}
              label={pick(p.name, i18n.language)}
              hint={[t('programs.days', { count: p.days }), t(`programs.level.${p.level}`).toLowerCase(), t('programs.minutes', { count: programMinutes(p) })].join(', ')}
              onPress={() => router.push({ pathname: '/program/[id]', params: { id: p.id } })}
            />
          ))}
        </Rows>
      ))}
    </Page>
  );
}
