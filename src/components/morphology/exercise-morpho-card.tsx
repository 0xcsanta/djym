import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RuleText } from '@/components/morphology/advice-card';
import { MorphoNotice, useMorphoMarks } from '@/components/morphology/recommended';
import { Text } from '@/components/ui/text';
import { Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { rulesForExercise } from '@/lib/morpho-rules';
import { useUserMorphology } from '@/lib/morphology';

/** Sur la page d'un exercice : ce que la morphologie de la personne y change. Rien si rien ne ressort. */
export function ExerciseMorphoCard({ slug }: { slug: string | null }) {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const { profile } = useUserMorphology(userId);
  const marks = useMorphoMarks();
  const found = rulesForExercise(slug, profile);
  if (!found.length) return null;
  return (
    <View style={styles.card}>
      <Text variant="bodyStrong" accessibilityRole="header">
        {t('morpho.card.title')}
      </Text>
      <MorphoNotice slug={slug} marks={marks} />
      {found.slice(0, 3).map((rule) => (
        <RuleText key={rule.id} rule={rule} />
      ))}
      <Pressable onPress={() => router.push('/morphology')} accessibilityRole="link" style={styles.link}>
        <Text variant="label" tone="accentText">
          {t('morpho.card.see')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  link: { minHeight: TouchTarget, justifyContent: 'center' },
});
