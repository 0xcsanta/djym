import { Pressable, StyleSheet, View } from 'react-native';

import { Grow } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/hooks/use-theme';

const HEIGHT = 120;

type Props = {
  values: number[];
  /** texte lu par le lecteur d'écran pour chaque barre */
  labels: string[];
  /** sous la première et la dernière barre */
  from: string;
  to: string;
  selected: number;
  onSelect?: (index: number) => void;
  /** résumé du graphique */
  label: string;
};

/** Une barre par semaine ou par mois, la choisie en couleur. Toucher une barre affiche sa valeur au-dessus. */
export function Bars({ values, labels, from, to, selected, onSelect, label }: Props) {
  const theme = useTheme();
  const max = Math.max(...values, 0);
  return (
    <View accessibilityLabel={label}>
      <View style={styles.row}>
        {values.map((v, i) => (
          <Pressable
            key={i}
            disabled={!onSelect}
            onPress={() => onSelect?.(i)}
            accessibilityRole={onSelect ? 'button' : undefined}
            accessibilityLabel={labels[i]}
            aria-pressed={onSelect ? i === selected : undefined}
            style={styles.slot}>
            {/* une semaine vide garde un trait : on voit qu'elle existe */}
            <Grow
              axis="height"
              value={max > 0 ? v / max : 0}
              min={3}
              delay={i * 28}
              style={[styles.bar, { backgroundColor: i === selected ? theme.accent : theme.bar }]}
            />
          </Pressable>
        ))}
      </View>
      <View style={styles.axis}>
        <Text variant="caption" tone="ink2">
          {from}
        </Text>
        <Text variant="caption" tone="ink2">
          {to}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', height: HEIGHT },
  slot: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 4 },
  bar: { borderRadius: 4 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6, paddingHorizontal: 4 },
});
