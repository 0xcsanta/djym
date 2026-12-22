import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import type { Routine } from '@/lib/routines';

type Props = {
  routine: Routine;
  onStart: () => void;
  /** menu ⋮ (modifier, dupliquer, supprimer) ; absent sur l'onglet Séance */
  onMenu?: () => void;
  onPress?: () => void;
};

const PREVIEW = 4;

export function RoutineCard({ routine, onStart, onMenu, onPress }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const library = useExerciseLibrary((s) => s.exercises);
  const byId = new Map(library.map((e) => [e.id, e]));
  const marks = useMorphoMarks();
  const preview = routine.exercises.slice(0, PREVIEW).map((ex) => {
    const lib = byId.get(ex.exerciseId);
    return {
      name: lib ? exerciseName(lib, i18n.language) : t('routines.unknownExercise'),
      slug: lib?.slug,
    };
  });
  const rest = routine.exercises.length - PREVIEW;

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <View style={styles.top}>
        <Pressable
          onPress={onPress}
          disabled={!onPress}
          accessibilityRole="button"
          accessibilityHint={onPress ? t('routines.edit') : undefined}
          style={styles.info}>
          <Text variant="heading" style={styles.name} numberOfLines={2}>
            {routine.name}
          </Text>
          <Text variant="caption" tone="ink2">
            {t('routines.exercises', { count: routine.exercises.length })}
          </Text>
        </Pressable>
        {onMenu ? (
          <Pressable
            onPress={onMenu}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${t('routines.menu')}, ${routine.name}`}
            style={styles.menu}>
            <Ionicons name="ellipsis-vertical" size={20} color={theme.ink2} />
          </Pressable>
        ) : null}
      </View>

      {preview.length ? (
        <Text tone="ink2" numberOfLines={2} style={styles.summary}>
          {preview.map((p, i) => (
            <Fragment key={i}>
              {i ? ' · ' : ''}
              <MorphoMark slug={p.slug} marks={marks} size={12} />
              {p.name}
            </Fragment>
          ))}
          {rest > 0 ? ` ${t('routines.more', { count: rest })}` : ''}
        </Text>
      ) : null}

      <Pressable
        onPress={onStart}
        accessibilityRole="button"
        accessibilityLabel={`${t('routines.start')} ${routine.name}`}
        style={({ pressed }) => [styles.start, { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 }]}>
        <Ionicons name="play" size={18} color={theme.onPrimary} />
        <Text variant="bodyStrong" style={{ color: theme.onPrimary, fontFamily: Fonts.bold }}>
          {t('routines.start')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  info: { flex: 1, gap: 2 },
  name: { fontFamily: Fonts.bold },
  menu: { width: TouchTarget, height: TouchTarget, alignItems: 'center', justifyContent: 'center', marginTop: -10, marginRight: -12 },
  summary: { lineHeight: 21 },
  start: {
    minHeight: TouchTarget,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.one,
  },
});
