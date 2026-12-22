import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { ExerciseGuide } from '@/components/exercise/exercise-guide';
import { MorphoNotice, useMorphoMarks } from '@/components/morphology/recommended';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { exerciseName, mediaUrls, type LibraryExercise } from '@/lib/exercises';

type Props = {
  exercise: LibraryExercise | undefined;
  visible: boolean;
  onClose: () => void;
  /** bouton sous les infos, avant les conseils, par ex. « Sélectionner cet exercice » */
  action?: { label: string; onPress: () => void; selected?: boolean };
};

/** Fiche d'un exercice : animation, muscles travaillés, matériel. */
export function ExerciseInfoSheet({ exercise, visible, onClose, action }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const marks = useMorphoMarks();
  if (!exercise) return null;
  const name = exerciseName(exercise, i18n.language);
  const urls = mediaUrls(exercise);
  const secondary = exercise.secondary_muscles.filter((m) => m !== exercise.primary_muscle);

  return (
    <Sheet visible={visible} onClose={onClose} title={name}>
      <View style={styles.body}>
        <MorphoNotice slug={exercise.slug} marks={marks} />
        {urls.length ? (
          <>
            <ExerciseAnimation urls={urls} label={name} style={styles.animation} />
            <Text variant="caption" tone="ink2">
              {t('exercise.credit')}
            </Text>
          </>
        ) : (
          <View style={[styles.empty, { backgroundColor: theme.surface2 }]}>
            <Text tone="ink2" style={styles.center}>
              {t('exercise.noMedia')}
            </Text>
          </View>
        )}

        <View style={[styles.facts, { borderTopColor: theme.line }]}>
          <Fact label={t('exercise.primary')} value={t(`muscles.${exercise.primary_muscle}`)} />
          {secondary.length ? (
            <Fact label={t('exercise.secondary')} value={secondary.map((m) => t(`muscles.${m}`)).join(', ')} />
          ) : null}
          <Fact label={t('exercise.equipment')} value={t(`equipment.${exercise.equipment}`)} />
        </View>

        {action ? (
          <View style={styles.action}>
            <Button variant={action.selected ? 'secondary' : 'primary'} label={action.label} onPress={action.onPress} />
          </View>
        ) : null}

        <View style={[styles.facts, { borderTopColor: theme.line }]}>
          <ExerciseGuide exercise={exercise} />
        </View>
      </View>
    </Sheet>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="label" tone="ink2">
        {label}
      </Text>
      <Text variant="bodyStrong">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: Spacing.two, paddingHorizontal: Spacing.three },
  // grande image : toute la largeur, presque carrée
  animation: { width: '100%', aspectRatio: 1, maxHeight: 420 },
  empty: { height: 120, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  center: { textAlign: 'center' },
  facts: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: Spacing.two, paddingTop: Spacing.two, gap: Spacing.three },
  fact: { gap: 2 },
  action: { marginTop: Spacing.two },
});
