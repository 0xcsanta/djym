import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressScale } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type TileProps = {
  label: string;
  /** état, sous le libellé */
  hint?: string;
  hintTone?: 'ink2' | 'okText';
  figure: ReactNode;
  onPress: () => void;
  /** absent : la tuile ouvre un écran ; sinon elle se choisit */
  selected?: boolean;
  role?: 'button' | 'radio' | 'checkbox';
  disabled?: boolean;
  /** dans une rangée de deux (Tiles pair) */
  half?: boolean;
};

/** Tuile carrée : un dessin et son nom. */
export function Tile({ label, hint, hintTone = 'ink2', figure, onPress, selected, role = 'button', disabled, half }: TileProps) {
  const theme = useTheme();
  return (
    <PressScale
      to={0.94}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      aria-checked={role === 'button' ? undefined : !!selected}
      style={[
        styles.cell,
        half && styles.half,
        styles.tile,
        {
          backgroundColor: selected ? theme.accentSoft : theme.surface2,
          borderColor: selected ? theme.active : 'transparent',
          opacity: disabled ? 0.4 : 1,
        },
      ]}>
      {figure}
      <Text variant="caption" tone={selected ? 'accentText' : 'ink'} numberOfLines={2} style={styles.label}>
        {label}
      </Text>
      {hint ? (
        <Text variant="caption" tone={hintTone} numberOfLines={2} style={styles.center}>
          {hint}
        </Text>
      ) : null}
    </PressScale>
  );
}

/** Tuiles par rangées de trois, ou de deux pour un choix entre deux. */
export function Tiles({ title, pair, children }: { title?: string; pair?: boolean; children: ReactNode }) {
  // rangée incomplète : des places vides gardent les tuiles à la même largeur
  const blanks = pair ? 0 : (3 - (Children.toArray(children).length % 3)) % 3;
  return (
    <View style={styles.group}>
      {title ? (
        <Text variant="label" tone="ink2" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <View style={styles.grid}>
        {children}
        {Array.from({ length: blanks }, (_, i) => (
          <View key={`blank${i}`} style={styles.cell} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  // trois par rangée, quelle que soit la largeur de l'écran
  cell: { flexBasis: '30%', flexGrow: 1, maxWidth: '32.4%' },
  half: { flexBasis: '45%', maxWidth: '49%' },
  tile: {
    minHeight: 108,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderWidth: 2,
    borderRadius: Radius.lg,
  },
  label: { textAlign: 'center', fontFamily: Fonts.semibold },
  center: { textAlign: 'center' },
});
