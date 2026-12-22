import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { guideFor } from '@/lib/exercise-guides';
import type { LibraryExercise } from '@/lib/exercises';
import { pick } from '@/lib/programs';

/** Conseils d'exécution : geste, respiration, tête, erreurs fréquentes et risques. */
export function ExerciseGuide({ exercise }: { exercise: LibraryExercise }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const guide = guideFor(exercise);
  const lang = i18n.language;
  return (
    <View style={styles.wrap}>
      <Text variant="heading" accessibilityRole="header" style={styles.bold}>
        {t('coach.guide.title')}
      </Text>
      {exercise.slug ? null : (
        <Text variant="caption" tone="ink2">
          {t('coach.guide.general')}
        </Text>
      )}
      <Part icon="walk-outline" title={t('coach.guide.how')}>
        <Text>{pick(guide.how, lang)}</Text>
      </Part>
      <Part icon="cloud-outline" title={t('coach.guide.breath')}>
        <Text>{pick(guide.breath, lang)}</Text>
      </Part>
      <Part icon="eye-outline" title={t('coach.guide.head')}>
        <Text>{pick(guide.head, lang)}</Text>
      </Part>
      <Part icon="close-circle-outline" title={t('coach.guide.mistakes')}>
        {guide.mistakes.map((m) => (
          <View key={m.en} style={styles.item}>
            <Text tone="ink2">•</Text>
            <Text style={styles.flex}>{pick(m, lang)}</Text>
          </View>
        ))}
      </Part>
      <Part icon="alert-circle-outline" color={theme.warmup} title={t('coach.guide.risk')}>
        <Text>{pick(guide.risk, lang)}</Text>
      </Part>
      <Text variant="caption" tone="ink2">
        {t('coach.guide.pain')}
      </Text>
    </View>
  );
}

function Part({ icon, title, color, children }: { icon: ComponentProps<typeof Ionicons>['name']; title: string; color?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.part}>
      <Ionicons name={icon} size={20} color={color ?? theme.accentText} style={styles.icon} />
      <View style={styles.flex}>
        <Text variant="label" tone="ink2">
          {title}
        </Text>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  bold: { fontFamily: Fonts.bold },
  flex: { flex: 1 },
  part: { flexDirection: 'row', gap: 12 },
  icon: { marginTop: 1 },
  item: { flexDirection: 'row', gap: Spacing.two },
});
