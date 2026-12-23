import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ExerciseFilters, useExerciseFilters } from '@/components/exercise/exercise-filters';
import { ExerciseRow } from '@/components/exercise/exercise-row';
import { useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { IconButton, PageBar } from '@/components/ui/page';
import { Screen } from '@/components/ui/surface';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { deleteCustomExercise, exerciseName, useExerciseLibrary } from '@/lib/exercises';

/** Bibliothèque : chercher un exercice, filtrer, ouvrir sa fiche ou créer le sien. */
export default function ExercisesScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const back = useBack('/train');
  const { exercises, status, load } = useExerciseLibrary();
  const marks = useMorphoMarks();
  const { filters, setFilters, results, canRecommend } = useExerciseFilters(exercises, marks);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen>
      <PageBar onBack={back} right={<IconButton icon="add" size={30} label={t('exercises.create')} onPress={() => router.push('/exercise/edit')} />} />
      <FlatList
        data={results}
        keyExtractor={(ex) => ex.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={14}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="display" accessibilityRole="header">
              {t('exercises.title')}
            </Text>
            <ExerciseFilters filters={filters} onChange={setFilters} canRecommend={canRecommend} />
            {exercises.length ? (
              <Text variant="caption" tone="ink2" accessibilityLiveRegion="polite">
                {t('exercises.count', { count: results.length })}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          status === 'loading' && !exercises.length ? (
            <ActivityIndicator color={theme.ink2} style={styles.state} />
          ) : status === 'error' && !exercises.length ? (
            <View style={styles.state}>
              <Text tone="ink2">{t('workout.picker.error')}</Text>
              <Button variant="secondary" label={t('workout.picker.retry')} onPress={() => load(true)} />
            </View>
          ) : (
            <Text tone="ink2" style={styles.state}>
              {t('workout.picker.noResult')}
            </Text>
          )
        }
        renderItem={({ item }) => {
          const row = (
            <ExerciseRow exercise={item} marks={marks} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.id } })} />
          );
          // seuls les exercices créés par la personne se suppriment
          if (!item.owner_id) return row;
          return (
            <SwipeToDelete
              kind="exercise"
              name={exerciseName(item, i18n.language)}
              onDelete={async () => {
                const res = await deleteCustomExercise(item.id);
                return res === 'ok' || (res === 'used' ? t('exercises.form.used') : false);
              }}>
              {row}
            </SwipeToDelete>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: PagePadding },
  header: { gap: Spacing.three, paddingBottom: Spacing.one },
  state: { gap: Spacing.three, paddingVertical: Spacing.four },
});
