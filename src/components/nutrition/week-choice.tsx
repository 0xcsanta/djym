import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { Spacing } from '@/constants/theme';

/** Cette semaine / semaine prochaine. */
export function WeekChoice({ next, onChange }: { next: boolean; onChange: (next: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <Choice label={t('nutrition.plan.thisWeek')} selected={!next} onPress={() => onChange(false)} />
      <Choice label={t('nutrition.plan.nextWeek')} selected={next} onPress={() => onChange(true)} />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two } });
