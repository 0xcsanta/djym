import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StyleArt } from '@/components/coach/style-art';
import { TechniqueInfo } from '@/components/coach/technique-info';
import { useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing } from '@/constants/theme';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, useExerciseLibrary, type LibraryExercise } from '@/lib/exercises';
import { pick } from '@/lib/programs';
import { partnersFor, techniquesFor, type Partner, type PartnerTechnique, type TechniqueId } from '@/lib/techniques';
import { isCompoundExercise } from '@/lib/zones';

type Props = {
  visible: boolean;
  onClose: () => void;
  exercise: LibraryExercise;
  /** note actuelle : sert à voir si la technique est déjà appliquée */
  notes: string;
  /** exercices déjà dans la séance ou la routine : on ne les repropose pas */
  usedIds: string[];
  onApply: (id: TechniqueId) => void;
  onPartner: (partner: Partner, note: string) => void;
};

/** Menu d'un exercice > « Changer de style » : explication, puis application en un geste. */
export function TechniqueSheet({ visible, onClose, exercise, notes, usedIds, onApply, onPartner }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('fr') ? 'fr' : 'en';
  const [openId, setOpenId] = useState<string | null>(null);
  const library = useExerciseLibrary((s) => s.exercises);
  const equipment = useUserAccount(useAuth().session?.user.id)?.equipment;
  const marks = useMorphoMarks();
  const list = techniquesFor(exercise.tracking);
  const technique = list.find((x) => x.id === openId);
  const applied = !!technique?.note && notes.includes(technique.note[lang]);
  const partners =
    technique?.kind === 'partner'
      ? partnersFor(technique.id as PartnerTechnique, exercise, library, equipment, marks, new Set(usedIds))
      : [];

  const close = () => {
    onClose();
    setOpenId(null);
  };

  const choose = (p: Partner) => {
    if (!technique) return;
    // la consigne va sur l'exercice d'isolation des deux
    const onNew = isCompoundExercise(exercise);
    if (!onNew && technique.note) onApply(technique.id as TechniqueId);
    onPartner(p, onNew ? (technique.note?.[lang] ?? '') : '');
    close();
  };

  return (
    <Sheet visible={visible} onClose={close} title={technique ? pick(technique.name, lang) : t('coach.techniques.title')}>
      {technique ? (
        <View style={styles.body}>
          <TechniqueInfo technique={technique} />
          {technique.kind === 'partner' ? (
            <View>
              <Text variant="label" tone="ink2">
                {t(partners.length ? 'coach.techniques.pickPartner' : 'coach.techniques.noPartner')}
              </Text>
              <View style={styles.partners}>
                {partners.map((p) => (
                  <SheetAction key={p.exercise.id} label={exerciseName(p.exercise, lang)} onPress={() => choose(p)} />
                ))}
              </View>
            </View>
          ) : (
            <Button
              label={t(applied ? 'coach.techniques.applied' : 'coach.techniques.apply')}
              disabled={applied}
              onPress={() => {
                onApply(technique.id as TechniqueId);
                close();
              }}
            />
          )}
          <Button variant="ghost" label={t('coach.techniques.back')} onPress={() => setOpenId(null)} />
        </View>
      ) : (
        list.map((x) => (
          <SheetAction
            key={x.id}
            figure={<StyleArt id={x.id} size={42} />}
            label={pick(x.name, lang)}
            hint={pick(x.short, lang)}
            onPress={() => setOpenId(x.id)}
          />
        ))
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingTop: Spacing.one },
  // SheetAction a déjà sa marge
  partners: { marginHorizontal: -PagePadding },
});
