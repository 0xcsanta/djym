import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { NumberInput } from '@/components/ui/number-input';
import { IconButton } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { MAX_SETS, withNewSet, type DraftExercise, type DraftSet } from '@/lib/workout-edit';
import { FIELDS } from '@/lib/workout-store';

type Props = { name: string; exercise: DraftExercise; onChange: (next: DraftExercise) => void };

/** Un exercice d'une séance terminée, avec ses chiffres modifiables. */
export function EditSets({ name, exercise, onChange }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { unit } = useWeight();
  const fields = FIELDS[exercise.tracking];
  const change = (id: string, fn: (s: DraftSet) => DraftSet) => onChange({ ...exercise, sets: exercise.sets.map((s) => (s.id === id ? fn(s) : s)) });

  return (
    <View style={[styles.exercise, { borderTopColor: theme.line }]}>
      <Text variant="bodyStrong">{name}</Text>
      {exercise.sets.map((s, i) => (
        <View key={s.id} style={styles.row}>
          <Text tone="ink2" style={styles.rank}>
            {s.type === 'normal' ? exercise.sets.slice(0, i + 1).filter((x) => x.type !== 'warmup').length : t(`workout.setShort.${s.type}`)}
          </Text>
          {fields.map((f) => {
            const label = f === 'weight' ? unit : t(`workout.fields.${f}`);
            return (
              <View key={f} style={[styles.field, { backgroundColor: theme.input }]}>
                <NumberInput
                  value={s.values[f]}
                  onChange={(v) => change(s.id, (x) => ({ ...x, values: { ...x.values, [f]: v } }))}
                  unit={f === 'weight' ? unit : undefined}
                  whole={f === 'reps' || f === 'seconds'}
                  placeholder="0"
                  placeholderTextColor={theme.ink2}
                  selectTextOnFocus
                  accessibilityLabel={`${name}, ${i + 1}, ${label}`}
                  style={[styles.input, { color: theme.ink }]}
                />
                <Text variant="caption" tone="ink2" pointerEvents="none">
                  {label.toLowerCase()}
                </Text>
              </View>
            );
          })}
          <IconButton
            icon="close"
            size={20}
            tone="ink2"
            label={t('log.removeSet', { n: i + 1 })}
            onPress={() => onChange({ ...exercise, sets: exercise.sets.filter((x) => x.id !== s.id) })}
          />
        </View>
      ))}
      {exercise.sets.length < MAX_SETS ? <Button variant="ghost" label={t('log.addSet')} onPress={() => onChange(withNewSet(exercise))} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  exercise: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  rank: { width: 22, textAlign: 'center' },
  field: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', borderRadius: Radius.md, paddingRight: 12 },
  input: { flex: 1, minWidth: 0, height: 46, textAlign: 'center', fontFamily: Fonts.displayBold, fontSize: 18, paddingLeft: 12 },
});
