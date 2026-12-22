import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';

type Side = { label: string; onPress: () => void; disabled?: boolean };

/** « ‹ Cette semaine › » : se déplacer d'une période à l'autre. */
export function StepperNav({ title, hint, previous, next }: { title: string; hint?: string; previous: Side; next: Side }) {
  return (
    <View style={styles.row}>
      <IconButton icon="chevron-back" size={22} label={previous.label} disabled={previous.disabled} onPress={previous.onPress} />
      <View style={styles.main} accessibilityLiveRegion="polite">
        <Text variant="heading" style={styles.title}>
          {title}
        </Text>
        {hint ? (
          <Text variant="caption" tone="ink2" style={styles.center}>
            {hint}
          </Text>
        ) : null}
      </View>
      <IconButton icon="chevron-forward" size={22} label={next.label} disabled={next.disabled} onPress={next.onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginHorizontal: -10 },
  main: { flex: 1 },
  title: { textAlign: 'center' },
  center: { textAlign: 'center' },
});
