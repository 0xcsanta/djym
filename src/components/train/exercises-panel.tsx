import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTabBarSpace } from '@/components/ui/tab-bar-space';
import { ExerciseAnimation } from '@/components/exercise/exercise-animation';
import { MorphoLabel, useMorphoMarks } from '@/components/morphology/recommended';
import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  EQUIPMENT_LIST,
  exerciseName,
  mediaUrls,
  MUSCLE_FILTERS,
  searchExercises,
  useExerciseLibrary,
} from '@/lib/exercises';

const MINE = 'mine';
const FOR_YOU = 'forYou';

/** Onglet Entraînement > Exercices : bibliothèque, recherche, filtres et exercices perso. */
export function ExercisesPanel() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const tabSpace = useTabBarSpace();
  const router = useRouter();
  const { exercises, status, load } = useExerciseLibrary();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [equipmentOpen, setEquipmentOpen] = useState(false);
  const lang = i18n.language;
  const marks = useMorphoMarks();
  const { recommended } = marks;
  // le filtre disparaît si l'analyse est effacée pendant qu'il est actif
  const active = filter === FOR_YOU && !recommended.size ? null : filter;

  useEffect(() => {
    void load();
  }, [load]);

  const results = useMemo(
    () =>
      searchExercises(
        exercises,
        {
          query,
          muscle: active === MINE || active === FOR_YOU ? null : active,
          equipment,
          mineOnly: active === MINE,
          only: active === FOR_YOU ? recommended : null,
        },
        lang,
      ),
    [exercises, query, active, equipment, lang, recommended],
  );

  const chips: (string | null)[] = [null, ...(recommended.size ? [FOR_YOU] : []), MINE, ...MUSCLE_FILTERS];

  const header = (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <Text variant="label" tone="ink2" style={styles.flex}>
          {t('exercises.count', { count: results.length })}
        </Text>
        <Pressable
          onPress={() => router.push('/exercise/edit')}
          accessibilityRole="button"
          accessibilityLabel={t('exercises.create')}
          style={({ pressed }) => [styles.createBtn, { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 }]}>
          <Ionicons name="add" size={20} color={theme.onPrimary} />
          <Text variant="label" style={{ color: theme.onPrimary, fontFamily: Fonts.bold }}>
            {t('exercises.create')}
          </Text>
        </Pressable>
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

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        <Pressable
          onPress={() => setEquipmentOpen(true)}
          accessibilityRole="button"
          style={[styles.filter, styles.equipChip, { backgroundColor: equipment ? theme.ink : theme.surface2 }]}>
          <Text variant="label" style={{ color: equipment ? theme.bg : theme.ink2, fontFamily: Fonts.semibold }}>
            {equipment ? t(`equipment.${equipment}`) : t('exercises.allEquipment')}
          </Text>
          <Ionicons name="chevron-down" size={14} color={equipment ? theme.bg : theme.ink2} />
        </Pressable>
        {chips.map((c) => {
          const on = active === c;
          return (
            <Pressable
              key={c ?? 'all'}
              onPress={() => setFilter(c)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.filter, c === FOR_YOU && styles.equipChip, { backgroundColor: on ? theme.ink : theme.surface2 }]}>
              {c === FOR_YOU ? <Ionicons name="star" size={13} color={on ? theme.bg : theme.accentText} /> : null}
              <Text variant="label" style={{ color: on ? theme.bg : theme.ink2, fontFamily: Fonts.semibold }}>
                {c === null ? t('workout.picker.all') : c === FOR_YOU ? t('morpho.recommended.filter') : c === MINE ? t('exercises.mine') : t(`muscles.${c}`)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

    </View>
  );

  return (
    <View style={styles.flex}>
      <FlatList
        data={status === 'loading' && !exercises.length ? [] : results}
        keyExtractor={(ex) => ex.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={20}
        contentContainerStyle={[styles.content, { paddingTop: Spacing.two, paddingBottom: tabSpace }]}
        ListHeaderComponent={header}
        ListEmptyComponent={
          status === 'loading' ? (
            <View style={styles.state}>
              <ActivityIndicator color={theme.ink2} />
              <Text tone="ink2">{t('workout.picker.loading')}</Text>
            </View>
          ) : status === 'error' && !exercises.length ? (
            <View style={styles.state}>
              <Text tone="ink2" style={styles.center}>
                {t('workout.picker.error')}
              </Text>
              <Button variant="secondary" label={t('workout.picker.retry')} onPress={() => load(true)} />
            </View>
          ) : (
            <Text tone="ink2" style={[styles.center, styles.state]}>
              {t('workout.picker.noResult')}
            </Text>
          )
        }
        renderItem={({ item }) => {
          const media = mediaUrls(item);
          return (
            <Pressable
              onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.id } })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.item, { borderBottomColor: theme.line }, pressed && { opacity: 0.7 }]}>
              {media.length ? (
                <ExerciseAnimation urls={media} label="" animate={false} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbEmpty, { backgroundColor: theme.surface2 }]}>
                  <Ionicons name="barbell-outline" size={20} color={theme.ink2} />
                </View>
              )}
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={2}>
                  {exerciseName(item, lang)}
                </Text>
                <Text variant="caption" tone="ink2">
                  {t(`muscles.${item.primary_muscle}`)} · {t(`equipment.${item.equipment}`)}
                </Text>
                <MorphoLabel slug={item.slug} marks={marks} />
              </View>
              {item.owner_id ? (
                <View style={[styles.badge, { backgroundColor: theme.surface2 }]}>
                  <Text variant="caption">{t('exercises.custom')}</Text>
                </View>
              ) : null}
              <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
            </Pressable>
          );
        }}
      />

      <Sheet visible={equipmentOpen} onClose={() => setEquipmentOpen(false)} title={t('exercises.equipmentTitle')}>
        {[null, ...EQUIPMENT_LIST].map((e) => (
          <SheetAction
            key={e ?? 'all'}
            label={e ? t(`equipment.${e}`) : t('exercises.allEquipment')}
            selected={equipment === e}
            onPress={() => {
              setEquipment(e);
              setEquipmentOpen(false);
            }}
          />
        ))}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingBottom: Spacing.five },
  headerBlock: { gap: Spacing.two, paddingBottom: Spacing.one },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: TouchTarget - 6,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    minHeight: 46,
  },
  searchInput: { flex: 1, fontFamily: Fonts.regular, fontSize: 16, paddingVertical: 10 },
  filters: { gap: 6, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  filter: { minHeight: 34, paddingHorizontal: 12, borderRadius: Radius.pill, justifyContent: 'center' },
  equipChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  count: { paddingHorizontal: Spacing.three },
  state: { alignItems: 'center', gap: Spacing.three, padding: Spacing.five },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 64,
  },
  thumb: { width: 52, height: 52, borderRadius: Radius.sm },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.pill },
});
