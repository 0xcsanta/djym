import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressScale } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { PagePadding, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  figure: ReactNode;
  label: string;
  hint?: string;
  onPress: () => void;
  /** absent : la carte lance quelque chose ; sinon elle se choisit */
  selected?: boolean;
};

/** Grande carte à choisir : le dessin dit de quoi il s'agit avant qu'on lise. */
export function PictureChoice({ figure, label, hint, onPress, selected }: Props) {
  const theme = useTheme();
  return (
    <PressScale
      onPress={onPress}
      accessibilityRole={selected === undefined ? 'button' : 'radio'}
      aria-checked={selected}
      style={[
        styles.card,
        { backgroundColor: selected ? theme.accentSoft : theme.surface2, borderColor: selected ? theme.primary : 'transparent' },
      ]}>
      <View style={styles.figure}>{figure}</View>
      <View style={styles.text}>
        <Text variant="heading" tone={selected ? 'accentText' : 'ink'}>
          {label}
        </Text>
        {hint ? (
          <Text variant="label" tone="ink2">
            {hint}
          </Text>
        ) : null}
      </View>
      {selected ? <Ionicons name="checkmark-circle" size={24} color={theme.accentText} /> : null}
    </PressScale>
  );
}

/** Les cartes d'une même question. `inset` : dans un panneau, qui n'a pas de marge. */
export function PictureChoices({ inset, children }: { inset?: boolean; children: ReactNode }) {
  return <View style={[styles.list, inset && styles.inset]}>{children}</View>;
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  inset: { paddingHorizontal: PagePadding, paddingTop: Spacing.one, paddingBottom: Spacing.two },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 104, padding: 12, borderWidth: 2, borderRadius: Radius.lg },
  figure: { width: 82, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 2 },
  text: { flex: 1, gap: 3 },
});
