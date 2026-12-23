import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { StyleArt } from '@/components/coach/style-art';
import { TechniqueInfo } from '@/components/coach/technique-info';
import { Button } from '@/components/ui/button';
import { PictureChoice, PictureChoices } from '@/components/ui/picture-choice';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing } from '@/constants/theme';
import { pick } from '@/lib/programs';
import { TECHNIQUES, type Technique } from '@/lib/techniques';

const ALL: readonly Technique[] = TECHNIQUES;
const GROUPS = [
  { key: 'easy', list: ALL.filter((x) => x.easy) },
  { key: 'hard', list: ALL.filter((x) => !x.easy) },
] as const;

/** Styles de séance : d'autres façons de faire ses séries. Les plus simples d'abord, l'explication s'ouvre dans un panneau. */
export default function TechniquesScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [open, setOpen] = useState<Technique | null>(null);
  return (
    <CoachScreen
      title={t('coach.techniques.title')}
      intro={t('coach.techniques.intro')}
      footer={<Button label={t('coach.techniques.build')} onPress={() => router.push('/custom-session')} />}>
      {GROUPS.map((g) => (
        <View key={g.key} style={styles.group}>
          <View>
            <Text variant="title" accessibilityRole="header">
              {t(`coach.techniques.${g.key}`)}
            </Text>
            <Text variant="label" tone="ink2">
              {t(`coach.techniques.${g.key}Hint`)}
            </Text>
          </View>
          <PictureChoices>
            {g.list.map((x) => (
              <PictureChoice
                key={x.id}
                figure={<StyleArt id={x.id} size={66} />}
                label={pick(x.name, i18n.language)}
                hint={pick(x.short, i18n.language)}
                onPress={() => setOpen(x)}
              />
            ))}
          </PictureChoices>
        </View>
      ))}
      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open ? pick(open.name, i18n.language) : ''}>
        <View style={styles.sheet}>{open ? <TechniqueInfo technique={open} /> : null}</View>
      </Sheet>
    </CoachScreen>
  );
}

const styles = StyleSheet.create({
  group: { gap: 12, marginTop: Spacing.two },
  sheet: { paddingHorizontal: PagePadding, paddingBottom: 8 },
});
