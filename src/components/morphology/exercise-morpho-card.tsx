import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RuleText } from '@/components/morphology/advice-card';
import { MorphoNotice, useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { rulesForExercise } from '@/lib/morpho-rules';
import { useUserMorphology } from '@/lib/morphology';

/** Sur la page d'un exercice : ce que la morphologie de la personne y change. Rien si rien ne ressort. */
export function ExerciseMorphoCard({ slug }: { slug: string | null }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const { profile } = useUserMorphology(userId);
  const marks = useMorphoMarks();
  const found = rulesForExercise(slug, profile);
  if (!found.length) return null;
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Text variant="heading" accessibilityRole="header">
        {t('morpho.card.title')}
      </Text>
      <MorphoNotice slug={slug} marks={marks} />
      {found.slice(0, 3).map((rule) => (
        <RuleText key={rule.id} rule={rule} />
      ))}
      <Button variant="ghost" label={t('morpho.card.see')} onPress={() => router.push('/morphology')} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
});
