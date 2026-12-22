import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { GearFigure } from '@/components/exercise/gear-figure';
import { MuscleFigure } from '@/components/exercise/muscle-figure';
import { Tile, Tiles } from '@/components/ui/tiles';
import { PagePadding, Spacing } from '@/constants/theme';
import { EQUIPMENT_LIST, MUSCLE_FILTERS } from '@/lib/exercises';

type Props = {
  selected: (key: string) => boolean;
  onSelect: (key: string) => void;
  /** plusieurs choix possibles */
  multi?: boolean;
  /** à ne pas proposer */
  without?: string;
};

type Group = 'upper' | 'lower' | 'whole';
const LOWER = ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'];
const WHOLE = ['full_body', 'cardio', 'other'];
const groupOf = (m: string): Group => (LOWER.includes(m) ? 'lower' : WHOLE.includes(m) ? 'whole' : 'upper');

/** Choix d'un muscle, dessin à l'appui. À placer dans un panneau. */
export function MuscleTiles({ selected, onSelect, multi, without }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.sheet}>
      {(['upper', 'lower', 'whole'] as const).map((g) => (
        <Tiles key={g} title={t(`exercises.groups.${g}`)}>
          {MUSCLE_FILTERS.filter((m) => groupOf(m) === g && m !== without).map((m) => (
            <Tile
              key={m}
              label={t(`muscles.${m}`)}
              figure={<MuscleFigure muscle={m} size={64} />}
              role={multi ? 'checkbox' : 'radio'}
              selected={selected(m)}
              onPress={() => onSelect(m)}
            />
          ))}
        </Tiles>
      ))}
    </View>
  );
}

/** Choix d'un matériel, dessin à l'appui. */
export function GearTiles({ selected, onSelect }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.sheet}>
      <Tiles>
        {EQUIPMENT_LIST.map((e) => (
          <Tile
            key={e}
            label={t(`equipment.${e}`)}
            figure={<GearFigure gear={e} size={60} />}
            role="radio"
            selected={selected(e)}
            onPress={() => onSelect(e)}
          />
        ))}
      </Tiles>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingTop: Spacing.one, paddingBottom: Spacing.two },
});
