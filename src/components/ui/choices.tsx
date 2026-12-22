import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Choice } from '@/components/coach/choice';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';

type Props<T extends string> = {
  label?: string;
  items: { key: T; label: string }[];
  selected: (key: T) => boolean;
  onSelect: (key: T) => void;
  /** plusieurs réponses possibles */
  multi?: boolean;
  children?: ReactNode;
};

/** Question à choix : un libellé et des pastilles. */
export function Choices<T extends string>({ label, items, selected, onSelect, multi, children }: Props<T>) {
  return (
    <View style={styles.group} accessibilityRole={multi ? undefined : 'radiogroup'} accessibilityLabel={label}>
      {label ? (
        <Text variant="label" tone="ink2">
          {label}
        </Text>
      ) : null}
      <View style={styles.chips}>
        {items.map((it) => (
          <Choice
            key={it.key}
            label={it.label}
            selected={selected(it.key)}
            role={multi ? 'checkbox' : 'radio'}
            onPress={() => onSelect(it.key)}
          />
        ))}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
