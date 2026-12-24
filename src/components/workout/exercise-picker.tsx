import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ExerciseFilters, useExerciseFilters } from '@/components/exercise/exercise-filters';
import { ExerciseInfoSheet } from '@/components/exercise/exercise-info-sheet';
import { ExerciseRow } from '@/components/exercise/exercise-row';
import { useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/page';
import { DarkStatusBar } from '@/components/ui/dark-status-bar';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, PagePadding, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useExerciseLibrary, type LibraryExercise } from '@/lib/exercises';

type Props = {
  visible: boolean;
  onClose: () => void;
  onAdd: (list: LibraryExercise[]) => void;
  /** un seul exercice : le choisir ferme la liste */
  single?: boolean;
};

/** Choix d'un ou plusieurs exercices dans la bibliothèque : recherche + filtre par muscle. */
export function ExercisePicker({ visible, onClose, onAdd, single }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { exercises, status, load } = useExerciseLibrary();
  const [selected, setSelected] = useState<string[]>([]);
  const [infoFor, setInfoFor] = useState<LibraryExercise | undefined>(undefined);
  const marks = useMorphoMarks();
  const { filters, setFilters, reset, results, canRecommend } = useExerciseFilters(exercises, marks);

  useEffect(() => {
    if (visible) void load();
  }, [visible, load]);

  const close = () => {
    setSelected([]);
    reset();
    onClose();
  };

  const add = (ids: string[]) => {
    const byId = new Map(exercises.map((e) => [e.id, e]));
    onAdd(ids.map((id) => byId.get(id)).filter((e): e is LibraryExercise => !!e));
    close();
  };

  const toggle = (id: string) => {
    if (single) add([id]);
    else setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <View style={[styles.root, { backgroundColor: theme.bg, paddingTop: insets.top || Spacing.three }]}>
        <DarkStatusBar />
        <View style={styles.inner}>
          <View style={styles.header}>
            <Pressable onPress={close} hitSlop={8} accessibilityRole="button" style={styles.headerBtn}>
              <Text variant="bodyStrong" tone="accentText">
                {t('workout.cancel')}
              </Text>
            </Pressable>
            <Text variant="heading" style={styles.headerTitle} accessibilityRole="header">
              {t(single ? 'imports.pick' : 'workout.picker.title')}
            </Text>
            <View style={styles.headerBtn} />
          </View>

          <View style={styles.filters}>
            <ExerciseFilters filters={filters} onChange={setFilters} canRecommend={canRecommend} />
          </View>

          {status === 'loading' && !exercises.length ? (
            <View style={styles.state}>
              <ActivityIndicator color={theme.ink2} />
              <Text tone="ink2">{t('workout.picker.loading')}</Text>
            </View>
          ) : status === 'error' && !exercises.length ? (
            <View style={styles.state}>
              <Text tone="ink2" style={styles.centerText}>
                {t('workout.picker.error')}
              </Text>
              <Button variant="secondary" label={t('workout.picker.retry')} onPress={() => load(true)} />
            </View>
          ) : (
            <FlatList
              data={results}
              keyExtractor={(ex) => ex.id}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              initialNumToRender={20}
              contentContainerStyle={styles.list}
              ListEmptyComponent={
                <Text tone="ink2" style={[styles.centerText, styles.state]}>
                  {t('workout.picker.noResult')}
                </Text>
              }
              renderItem={({ item }) => {
                const on = selected.includes(item.id);
                return (
                  <ExerciseRow
                    exercise={item}
                    marks={marks}
                    selected={single ? undefined : on}
                    // toucher la ligne choisit l'exercice, le « i » ouvre sa fiche
                    onPress={() => toggle(item.id)}
                    trailing={
                      <>
                        <IconButton
                          icon="information-circle-outline"
                          size={22}
                          tone="ink2"
                          label={t('exercise.details')}
                          onPress={() => setInfoFor(item)}
                        />
                        {single ? null : (
                          // même geste que la ligne, déjà annoncée comme case à cocher : inutile de la lire deux fois
                          <Pressable onPress={() => toggle(item.id)} aria-hidden tabIndex={-1} style={styles.markPress}>
                            <View
                              style={[
                                styles.mark,
                                on ? { backgroundColor: theme.primary, borderColor: theme.accent } : { borderColor: theme.ghost },
                              ]}>
                              {on ? <Ionicons name="checkmark" size={16} color={theme.onPrimary} /> : null}
                            </View>
                          </Pressable>
                        )}
                      </>
                    }
                  />
                );
              }}
            />
          )}

          <ExerciseInfoSheet
            exercise={infoFor}
            visible={!!infoFor}
            onClose={() => setInfoFor(undefined)}
            action={
              infoFor
                ? {
                    label: selected.includes(infoFor.id) ? t('workout.picker.unselect') : t('workout.picker.select'),
                    selected: selected.includes(infoFor.id),
                    onPress: () => {
                      toggle(infoFor.id);
                      setInfoFor(undefined);
                    },
                  }
                : undefined
            }
          />

          {selected.length ? (
            <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.three, borderTopColor: theme.line }]}>
              <Button label={t('workout.picker.add', { count: selected.length })} onPress={() => add(selected)} />
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  inner: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.two, minHeight: 52 },
  headerBtn: { minWidth: 80, minHeight: TouchTarget, justifyContent: 'center', paddingHorizontal: Spacing.two },
  headerTitle: { flex: 1, textAlign: 'center' },
  filters: { paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  list: { paddingHorizontal: PagePadding },
  state: { alignItems: 'center', gap: Spacing.three, padding: Spacing.five },
  centerText: { textAlign: 'center' },
  // toute la hauteur de la ligne et jusqu'au bord de l'écran
  markPress: { alignSelf: 'stretch', width: 34 + PagePadding, marginLeft: -8, marginRight: -PagePadding, paddingLeft: 10, justifyContent: 'center' },
  mark: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: PagePadding, paddingTop: 12, borderTopWidth: 1 },
});
