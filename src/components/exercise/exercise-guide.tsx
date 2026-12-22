import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { guideFor } from '@/lib/exercise-guides';
import type { LibraryExercise } from '@/lib/exercises';
import { pick } from '@/lib/programs';

/** « Pectoraux, triceps et épaules. Barre. » : muscles et matériel en une phrase. */
export function exerciseFacts(exercise: LibraryExercise, t: TFunction): string {
  const secondary = exercise.secondary_muscles.filter((m) => m !== exercise.primary_muscle).map((m) => t(`muscles.${m}`).toLowerCase());
  const muscles = [t(`muscles.${exercise.primary_muscle}`), ...secondary].join(', ');
  return `${muscles}. ${t(`equipment.${exercise.equipment}`)}.`;
}

/** Conseils d'exécution : geste, respiration, tête, erreurs fréquentes et risques. */
export function ExerciseGuide({ exercise }: { exercise: LibraryExercise }) {
  const { t, i18n } = useTranslation();
  const guide = guideFor(exercise);
  const lang = i18n.language;
  return (
    <View style={styles.wrap}>
      {exercise.slug ? null : (
        <Text variant="label" tone="ink2">
          {t('coach.guide.general')}
        </Text>
      )}
      <Text>{pick(guide.how, lang)}</Text>
      <Part title={t('coach.guide.mistakes')}>
        {guide.mistakes.map((m) => (
          <Text key={m.en}>{pick(m, lang)}</Text>
        ))}
      </Part>
      <Part title={t('coach.guide.breath')}>
        <Text>{pick(guide.breath, lang)}</Text>
      </Part>
      <Part title={t('coach.guide.head')}>
        <Text>{pick(guide.head, lang)}</Text>
      </Part>
      <Part title={t('coach.guide.risk')}>
        <Text>
          {pick(guide.risk, lang)} {t('coach.guide.pain')}
        </Text>
      </Part>
    </View>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.part}>
      <Text variant="bodyStrong" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  part: { gap: Spacing.one },
});
