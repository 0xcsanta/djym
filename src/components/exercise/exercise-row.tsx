import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { MorphoMark } from '@/components/morphology/recommended';
import { Text } from '@/components/ui/text';
import { Radius, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { exerciseName, mediaUrls, type LibraryExercise } from '@/lib/exercises';
import type { MorphoMarks } from '@/lib/morpho-rules';

type Props = {
  exercise: LibraryExercise;
  marks: MorphoMarks;
  onPress: () => void;
  hint?: string;
  trailing?: ReactNode;
  /** liste à cocher */ selected?: boolean;
};

/** Un exercice dans une liste : dessin, nom, muscle et matériel. */
export function ExerciseRow({ exercise, marks, onPress, hint, trailing, selected }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const media = mediaUrls(exercise);
  return (
    <View style={[styles.item, { borderBottomColor: theme.line }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole={selected === undefined ? 'button' : 'checkbox'}
        aria-checked={selected}
        accessibilityHint={hint}
        style={({ pressed }) => [styles.press, pressed && { opacity: 0.6 }]}>
        {media.length ? (
          <ExerciseAnimation urls={media} label="" animate={false} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.empty]}>
            <Ionicons name="barbell-outline" size={22} color={theme.ink2} />
          </View>
        )}
        <View style={styles.flex}>
          <Text variant="bodyStrong" numberOfLines={2} tone={selected ? 'accentText' : 'ink'}>
            <MorphoMark slug={exercise.slug} marks={marks} />
            {exerciseName(exercise, i18n.language)}
          </Text>
          <Text variant="caption" tone="ink2">
            {t(`muscles.${exercise.primary_muscle}`)}, {t(`equipment.${exercise.equipment}`).toLowerCase()}
          </Text>
        </View>
      </Pressable>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1 },
  press: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: TouchTarget + 24, paddingVertical: 6 },
  thumb: { width: 52, height: 58, borderRadius: Radius.sm },
  empty: { alignItems: 'center', justifyContent: 'center' },
});
