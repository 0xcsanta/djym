import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { ExerciseInfoSheet } from '@/components/exercise/exercise-info-sheet';
import { MorphoLabel, useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  exerciseName,
  mediaUrls,
  MUSCLE_FILTERS,
  searchExercises,
  useExerciseLibrary,
  type LibraryExercise,
} from '@/lib/exercises';

const FOR_YOU = 'forYou';

type Props = {
  visible: boolean;
  onClose: () => void;
  onAdd: (list: LibraryExercise[]) => void;
  /** un seul exercice : le choisir ferme la liste */
  single?: boolean;
};

/** Choix d'un ou plusieurs exercices dans la bibliothèque : recherche + filtre par muscle. */
export function ExercisePicker({ visible, onClose, onAdd, single }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { exercises, status, load } = useExerciseLibrary();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [infoFor, setInfoFor] = useState<LibraryExercise | undefined>(undefined);
  const lang = i18n.language;
  const marks = useMorphoMarks();
  const { recommended } = marks;
  const active = muscle === FOR_YOU && !recommended.size ? null : muscle;

  useEffect(() => {
    if (visible) void load();
  }, [visible, load]);

  const close = () => {
    setSelected([]);
    setQuery('');
    onClose();
  };

  const results = useMemo(() =>
      searchExercises(
        exercises,
        { query, muscle: active === FOR_YOU ? null : active, only: active === FOR_YOU ? recommended : null },
        lang,
      ),
    [exercises, active, query, lang, recommended],
  );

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

          <View style={[styles.search, { backgroundColor: theme.input }]}>
            <Ionicons name="search" size={18} color={theme.ink2} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('workout.picker.search')}
              placeholderTextColor={theme.ink2}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              accessibilityLabel={t('workout.picker.search')}
              style={[styles.searchInput, { color: theme.ink }]}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('common.clear')}>
                <Ionicons name="close-circle" size={18} color={theme.ink2} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
            style={styles.filtersScroll}>
            {[null, ...(recommended.size ? [FOR_YOU] : []), ...MUSCLE_FILTERS].map((m) => {
              const on = active === m;
              return (
                <Pressable
                  key={m ?? 'all'}
                  onPress={() => setMuscle(m)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={[styles.filter, m === FOR_YOU && styles.filterStar, { backgroundColor: on ? theme.ink : theme.surface2 }]}>
                  {m === FOR_YOU ? <Ionicons name="star" size={13} color={on ? theme.bg : theme.accentText} /> : null}
                  <Text variant="label" style={{ color: on ? theme.bg : theme.ink2, fontFamily: Fonts.semibold }}>
                    {m === null ? t('workout.picker.all') : m === FOR_YOU ? t('morpho.recommended.filter') : t(`muscles.${m}`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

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
              ListEmptyComponent={
                <Text tone="ink2" style={[styles.centerText, styles.state]}>
                  {t('workout.picker.noResult')}
                </Text>
              }
              renderItem={({ item }) => {
                const on = selected.includes(item.id);
                const media = mediaUrls(item);
                const name = exerciseName(item, lang);
                return (
                  <View
                    style={[
                      styles.item,
                      { borderBottomColor: theme.line },
                      on && { backgroundColor: theme.surface2 },
                    ]}>
                    {/* le rond sélectionne, le reste de la ligne ouvre l'aperçu */}
                    <Pressable
                      onPress={() => toggle(item.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={name}
                      style={styles.markHit}>
                      <View
                        style={[
                          styles.mark,
                          { backgroundColor: on ? theme.primary : 'transparent', borderColor: on ? theme.primary : theme.line },
                        ]}>
                        {on ? <Ionicons name="checkmark" size={16} color={theme.onPrimary} /> : null}
                      </View>
                    </Pressable>
                    <Pressable
                      onPress={() => setInfoFor(item)}
                      accessibilityRole="button"
                      accessibilityHint={t('exercise.details')}
                      style={({ pressed }) => [styles.preview, pressed && { opacity: 0.7 }]}>
                      {media.length ? (
                        <ExerciseAnimation urls={media} label="" animate={false} style={styles.thumb} />
                      ) : (
                        <View style={[styles.thumb, { backgroundColor: theme.surface2 }]} />
                      )}
                      <View style={styles.flex}>
                        <Text variant="bodyStrong" numberOfLines={2}>
                          {name}
                        </Text>
                        <Text variant="caption" tone="ink2">
                          {t(`muscles.${item.primary_muscle}`)} · {t(`equipment.${item.equipment}`)}
                        </Text>
                        <MorphoLabel slug={item.slug} marks={marks} />
                      </View>
                    </Pressable>
                  </View>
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
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.two, minHeight: 52 },
  headerBtn: { minWidth: 80, minHeight: TouchTarget, justifyContent: 'center', paddingHorizontal: Spacing.two },
  headerTitle: { flex: 1, textAlign: 'center' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    minHeight: 46,
  },
  searchInput: { flex: 1, fontFamily: Fonts.regular, fontSize: 16, paddingVertical: 10 },
  // sans flexShrink 0, une longue liste écrase les filtres sur le web
  filtersScroll: { flexGrow: 0, flexShrink: 0 },
  filters: { gap: 6, paddingHorizontal: Spacing.three, paddingVertical: 12 },
  filter: { minHeight: 34, paddingHorizontal: 12, borderRadius: Radius.pill, justifyContent: 'center' },
  filterStar: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  state: { alignItems: 'center', gap: Spacing.three, padding: Spacing.five },
  centerText: { textAlign: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 60,
  },
  thumb: { width: 48, height: 48, borderRadius: Radius.sm },
  markHit: { width: TouchTarget, height: TouchTarget, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
  preview: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TouchTarget },
  mark: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth },
});
