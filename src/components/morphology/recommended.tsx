import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary } from '@/lib/exercises';
import { marksFor, type MorphoMarks } from '@/lib/morpho-rules';
import { useUserMorphology } from '@/lib/morphology';

type MarkProps = { slug: string | null | undefined; marks: MorphoMarks };

/**
 * Exercices conseillés ou à faire avec précaution d'après la morphologie : les mêmes que sur l'écran
 * Morphologie. Vide tant que l'analyse n'est pas faite, ou si rien ne ressort du profil.
 */
export function useMorphoMarks(): MorphoMarks {
  const userId = useAuth().session?.user.id;
  const { profile } = useUserMorphology(userId);
  const equipment = useUserAccount(userId)?.equipment;
  const library = useExerciseLibrary((s) => s.exercises);
  return useMemo(() => marksFor(profile, library, equipment), [profile, library, equipment]);
}

function kindOf({ slug, marks }: MarkProps): 'caution' | 'label' | null {
  if (!slug) return null;
  return marks.caution.has(slug) ? 'caution' : marks.recommended.has(slug) ? 'label' : null;
}

/** Petite étoile ou petit triangle, à placer dans un <Text> juste avant le nom de l'exercice. */
export function MorphoMark({ slug, marks, size = 14 }: MarkProps & { size?: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const kind = kindOf({ slug, marks });
  if (!kind) return null;
  return (
    <Text accessibilityLabel={t(`morpho.recommended.${kind}`)}>
      <Ionicons
        name={kind === 'caution' ? 'warning' : 'star'}
        size={size}
        color={kind === 'caution' ? theme.warmup : theme.accentText}
      />{' '}
    </Text>
  );
}

/** Icône et texte : « Conseillé pour toi » ou « Avec précaution ». */
export function MorphoLabel({ slug, marks }: MarkProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const kind = kindOf({ slug, marks });
  if (!kind) return null;
  const color = kind === 'caution' ? theme.warmup : theme.accentText;
  return (
    <View style={styles.label}>
      <Ionicons name={kind === 'caution' ? 'warning' : 'star'} size={13} color={color} />
      <Text variant="caption" style={{ color, fontFamily: Fonts.semibold }}>
        {t(`morpho.recommended.${kind}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
