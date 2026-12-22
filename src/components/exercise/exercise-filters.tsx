import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SearchField } from '@/components/ui/search-field';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { EQUIPMENT_LIST, MUSCLE_FILTERS, searchExercises, type LibraryExercise } from '@/lib/exercises';
import type { MorphoMarks } from '@/lib/morpho-rules';

export type Filters = { query: string; muscle: string | null; equipment: string | null; forYou: boolean; mine: boolean };
const NONE: Filters = { query: '', muscle: null, equipment: null, forYou: false, mine: false };

/** Recherche et filtres de la bibliothèque, partagés entre la page Exercices et le choix d'exercices. */
export function useExerciseFilters(exercises: LibraryExercise[], marks: MorphoMarks) {
  const { i18n } = useTranslation();
  const [filters, setFilters] = useState<Filters>(NONE);
  const { recommended } = marks;
  // « Conseillés » disparaît si l'analyse est effacée pendant que le filtre est actif
  const forYou = filters.forYou && recommended.size > 0;
  const results = useMemo(
    () =>
      searchExercises(
        exercises,
        {
          query: filters.query,
          muscle: filters.muscle,
          equipment: filters.equipment,
          mineOnly: filters.mine,
          only: forYou ? recommended : null,
        },
        i18n.language,
      ),
    [exercises, filters, forYou, recommended, i18n.language],
  );
  return { filters: { ...filters, forYou }, setFilters, reset: () => setFilters(NONE), results, canRecommend: recommended.size > 0 };
}

type Props = { filters: Filters; onChange: (next: Filters) => void; canRecommend: boolean };

export function ExerciseFilters({ filters, onChange, canRecommend }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<'muscle' | 'equipment' | null>(null);
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  return (
    <View style={styles.wrap}>
      <SearchField value={filters.query} onChangeText={(query) => set({ query })} placeholder={t('workout.picker.search')} />
      <View style={styles.chips}>
        <Chip
          label={filters.muscle ? t(`muscles.${filters.muscle}`) : t('exercises.muscle')}
          on={!!filters.muscle}
          menu
          onPress={() => setOpen('muscle')}
        />
        <Chip
          label={filters.equipment ? t(`equipment.${filters.equipment}`) : t('exercises.equipmentTitle')}
          on={!!filters.equipment}
          menu
          onPress={() => setOpen('equipment')}
        />
        {canRecommend ? (
          <Chip label={t('morpho.recommended.filter')} on={filters.forYou} onPress={() => set({ forYou: !filters.forYou })} />
        ) : null}
        <Chip label={t('exercises.mine')} on={filters.mine} onPress={() => set({ mine: !filters.mine })} />
      </View>

      <Sheet visible={open === 'muscle'} onClose={() => setOpen(null)} title={t('exercises.muscle')}>
        {[null, ...MUSCLE_FILTERS].map((m) => (
          <SheetAction
            key={m ?? 'all'}
            label={m ? t(`muscles.${m}`) : t('workout.picker.all')}
            selected={filters.muscle === m}
            onPress={() => {
              set({ muscle: m });
              setOpen(null);
            }}
          />
        ))}
      </Sheet>
      <Sheet visible={open === 'equipment'} onClose={() => setOpen(null)} title={t('exercises.equipmentTitle')}>
        {[null, ...EQUIPMENT_LIST].map((e) => (
          <SheetAction
            key={e ?? 'all'}
            label={e ? t(`equipment.${e}`) : t('exercises.allEquipment')}
            selected={filters.equipment === e}
            onPress={() => {
              set({ equipment: e });
              setOpen(null);
            }}
          />
        ))}
      </Sheet>
    </View>
  );
}

function Chip({ label, on, menu, onPress }: { label: string; on: boolean; menu?: boolean; onPress: () => void }) {
  const theme = useTheme();
  const color = on ? theme.bg : theme.ink;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      aria-pressed={menu ? undefined : on}
      style={({ pressed }) => [styles.chip, { backgroundColor: on ? theme.ink : theme.surface2, opacity: pressed ? 0.7 : 1 }]}>
      <Text variant="label" style={{ color, fontFamily: Fonts.semibold }}>
        {label}
      </Text>
      {menu ? <Ionicons name="chevron-down" size={14} color={color} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 38, paddingHorizontal: 13, borderRadius: Radius.pill },
});
