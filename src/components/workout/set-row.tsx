import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { PlateStrip } from '@/components/workout/plate-strip';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { primeBeep } from '@/lib/beep';
import { formatNumber, parseNumber } from '@/lib/workout-math';
import {
  FIELDS,
  setE1rm,
  useWorkout,
  type Field,
  type Values,
  type WorkoutExercise,
  type WorkoutSet,
} from '@/lib/workout-store';

/** Largeurs des colonnes, partagées avec l'en-tête du tableau. */
export const COLUMNS = { set: 34, previous: 76, check: 44 } as const;

type Props = {
  exercise: WorkoutExercise;
  set: WorkoutSet;
  /** « 1 », « 2 »… ou la lettre du type de série */
  label: string;
  previous: Values;
  previousText: string;
  onPressLabel: () => void;
};

export function SetRow({ exercise, set, label, previous, previousText, onPressLabel }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const setValue = useWorkout((s) => s.setValue);
  const toggleDone = useWorkout((s) => s.toggleDone);
  const [shake, setShake] = useState(false);
  const fields = FIELDS[exercise.tracking];
  const weight = parseNumber(set.values.weight);
  const showPlates = exercise.equipment === 'barbell' && weight !== null && weight > 20;
  const labelColor = set.type === 'warmup' ? theme.warmup : set.type === 'normal' ? theme.ink : theme.danger;

  const onCheck = () => {
    primeBeep(); // le son de fin de repos doit être autorisé par un geste (iOS)
    const ok = toggleDone(exercise.id, set.id);
    if (!ok) {
      setShake(true);
      setTimeout(() => setShake(false), 900);
    }
  };

  const e1rm = set.record ? setE1rm(set) : null;

  return (
    <View>
      <View style={[styles.row, set.done && { backgroundColor: theme.doneRow }]}>
        <Pressable
          onPress={onPressLabel}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${t('workout.set')} ${label}, ${t(`workout.setTypes.${set.type}`)}`}
          style={styles.setCell}>
          <Text variant="heading" style={[styles.center, { color: labelColor, fontFamily: Fonts.displayBold }]}>
            {label}
          </Text>
        </Pressable>

        <Text variant="caption" tone="ink2" numberOfLines={1} style={styles.previous}>
          {previousText}
        </Text>

        {fields.map((f: Field) => (
          <View key={f} style={styles.cell}>
            {set.done ? (
              <Text variant="number" style={styles.doneValue}>
                {formatNumber(parseNumber(set.values[f]) ?? 0, i18n.language)}
              </Text>
            ) : (
              <TextInput
                value={set.values[f] ?? ''}
                onChangeText={(v) => setValue(exercise.id, set.id, f, v.replace(/[^0-9.,]/g, ''))}
                placeholder={previous[f] ? formatNumber(Number(previous[f]), i18n.language) : '–'}
                placeholderTextColor={theme.ink2}
                keyboardType={f === 'reps' || f === 'seconds' ? 'number-pad' : 'decimal-pad'}
                inputMode={f === 'reps' || f === 'seconds' ? 'numeric' : 'decimal'}
                selectTextOnFocus
                maxLength={7}
                accessibilityLabel={`${t('workout.set')} ${label}, ${t(`workout.fields.${f}`)}`}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.input,
                    color: theme.ink,
                    borderColor: shake && !set.values[f] && !previous[f] ? theme.danger : 'transparent',
                  },
                ]}
              />
            )}
            {f === 'weight' && showPlates ? <PlateStrip kg={weight} /> : null}
          </View>
        ))}

        <Pressable
          onPress={onCheck}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: set.done }}
          accessibilityLabel={t('workout.doneLabel', { n: label })}
          style={[styles.check, { backgroundColor: set.done ? theme.ok : theme.surface2 }]}>
          <Ionicons name="checkmark" size={22} color={set.done ? '#FFFFFF' : theme.ink2} />
        </Pressable>
      </View>

      {e1rm !== null ? (
        <View style={[styles.record, { backgroundColor: theme.recordSurface }]}>
          <View style={styles.recordDisc} />
          <Text variant="label" style={{ color: theme.record }}>
            {t('workout.record', { value: formatNumber(Math.round(e1rm * 2) / 2, i18n.language, 1) })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 58,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.three - 4,
    paddingVertical: 6,
  },
  setCell: { width: COLUMNS.set, minHeight: 40, justifyContent: 'center' },
  center: { textAlign: 'center' },
  previous: { width: COLUMNS.previous },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  input: {
    width: '100%',
    height: 42,
    borderRadius: Radius.sm + 1,
    borderWidth: 2,
    textAlign: 'center',
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    paddingVertical: 0,
  },
  doneValue: { fontSize: 19, lineHeight: 42 },
  check: { width: COLUMNS.check, height: 42, borderRadius: Radius.sm + 1, alignItems: 'center', justifyContent: 'center' },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginLeft: Spacing.three + COLUMNS.set + Spacing.two,
    marginBottom: Spacing.two,
    marginTop: 2,
    paddingVertical: 5,
    paddingLeft: 6,
    paddingRight: 10,
    borderRadius: Radius.pill,
  },
  recordDisc: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 5,
    borderColor: '#D62839',
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
});
