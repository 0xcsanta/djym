import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { TechniqueInfo, useTechniqueGoals } from '@/components/coach/technique-info';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { Sheet } from '@/components/ui/sheet';
import { PagePadding } from '@/constants/theme';
import { pick } from '@/lib/programs';
import { TECHNIQUES, type Technique } from '@/lib/techniques';

/** Les techniques avancées : une ligne chacune, l'explication s'ouvre dans un panneau. */
export default function TechniquesScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const goals = useTechniqueGoals();
  const [open, setOpen] = useState<Technique | null>(null);
  return (
    <CoachScreen
      title={t('coach.techniques.title')}
      intro={t('coach.techniques.intro')}
      footer={<Button label={t('coach.techniques.build')} onPress={() => router.push('/custom-session')} />}>
      <Rows>
        {TECHNIQUES.map((x) => (
          <Row key={x.id} label={pick(x.name, i18n.language)} hint={goals(x)} onPress={() => setOpen(x)} />
        ))}
      </Rows>
      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open ? pick(open.name, i18n.language) : ''}>
        <View style={styles.sheet}>{open ? <TechniqueInfo technique={open} /> : null}</View>
      </Sheet>
    </CoachScreen>
  );
}

const styles = StyleSheet.create({ sheet: { paddingHorizontal: PagePadding, paddingBottom: 8 } });
