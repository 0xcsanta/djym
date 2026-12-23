import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { exerciseFacts, ExerciseGuide } from '@/components/exercise/exercise-guide';
import { MorphoNotice, useMorphoMarks } from '@/components/morphology/recommended';
import { PagePadding, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { exerciseName, isLineDrawing, mediaUrls, type LibraryExercise } from '@/lib/exercises';

type Props = {
  exercise: LibraryExercise | undefined;
  visible: boolean;
  onClose: () => void;
  /** bouton sous les infos, avant les conseils, par ex. « Sélectionner cet exercice » */
  action?: { label: string; onPress: () => void; selected?: boolean };
};

/** Fiche d'un exercice : muscles et matériel, animation, conseils. */
export function ExerciseInfoSheet({ exercise, visible, onClose, action }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const marks = useMorphoMarks();
  if (!exercise) return null;
  const name = exerciseName(exercise, i18n.language);
  const urls = mediaUrls(exercise);

  return (
    <Sheet visible={visible} onClose={onClose} title={name}>
      <View style={styles.body}>
        <Text tone="ink2">{exerciseFacts(exercise, t)}</Text>
        <MorphoNotice slug={exercise.slug} marks={marks} />
        {urls.length ? (
          <View style={styles.media}>
            {/* même fond que la feuille, sinon le dessin inversé garde un cadre */}
            <ExerciseAnimation urls={urls} label={name} style={[styles.animation, { backgroundColor: theme.surface }]} />
            {isLineDrawing(urls[0]) ? (
              <Text variant="caption" tone="ink2">
                {t('exercise.credit')}
              </Text>
            ) : null}
          </View>
        ) : null}
        {action ? <Button variant={action.selected ? 'secondary' : 'primary'} label={action.label} onPress={action.onPress} /> : null}
        <ExerciseGuide exercise={exercise} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  media: { alignItems: 'center', gap: Spacing.one },
  animation: { width: '70%', aspectRatio: 1, maxHeight: 300 },
});
