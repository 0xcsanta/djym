import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Barbell } from '@/components/workout/barbell';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { primeBeep } from '@/lib/beep';
import { formatNumber, parseNumber, platesPerSide } from '@/lib/workout-math';
import { FIELDS, isComplete, useWorkout, type Field, type Values, type WorkoutExercise, type WorkoutSet } from '@/lib/workout-store';

const BAR = 20;

type Props = {
  exercise: WorkoutExercise;
  set: WorkoutSet;
  /** « Série 3 sur 4 » */
  title: string;
  previous: Values;
  /** toucher le titre : type de série, supprimer */
  onOptions: () => void;
  onValidated: () => void;
  /** série déjà faite, rouverte pour la corriger */
  onClose: () => void;
};

/** La série à faire, en grand : les disques à mettre, la charge, les répétitions, et un seul bouton. */
export function SetCard({ exercise, set, title, previous, onOptions, onValidated, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { setValue, toggleDone } = useWorkout.getState();
  const [missing, setMissing] = useState(false);
  const [focused, setFocused] = useState<Field | null>(null);
  const fields = FIELDS[exercise.tracking];
  const weight = parseNumber(set.values.weight) ?? parseNumber(previous.weight);
  const plates = exercise.equipment === 'barbell' && weight !== null && weight >= BAR ? platesPerSide(weight) : null;
  const platesText = plates
    ? plates.length
      ? t('workout.plates', { plates: plates.map((p) => formatNumber(p, i18n.language)).join(' + ') })
      : t('workout.platesNone')
    : undefined;

  const validate = () => {
    primeBeep(); // le son de fin de repos doit être autorisé par un geste (iOS)
    if (set.done ? isComplete(set.values, exercise.tracking) : toggleDone(exercise.id, set.id)) {
      setMissing(false);
      if (set.done) onClose();
      else onValidated();
    } else setMissing(true);
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.surface2 }]}>
      <Pressable
        onPress={onOptions}
        accessibilityRole="button"
        accessibilityHint={t('workout.setTypeTitle')}
        style={({ pressed }) => [styles.title, pressed && { opacity: 0.6 }]}>
        <Text tone="ink2">{title}</Text>
        <Ionicons name="chevron-down" size={15} color={theme.ink2} />
      </Pressable>

      {plates ? (
        <View style={styles.bar}>
          <Barbell plates={plates} scale={0.62} />
          <Text variant="caption" tone="ink2" style={styles.center}>
            {platesText}
          </Text>
        </View>
      ) : null}

      <View style={styles.fields}>
        {fields.map((f: Field) => {
          const whole = f === 'reps' || f === 'seconds';
          const empty = missing && !parseNumber(set.values[f]) && !previous[f];
          return (
            <View key={f} style={[styles.field, { backgroundColor: theme.bg, borderColor: empty ? theme.danger : focused === f ? theme.primary : 'transparent' }]}>
              <TextInput
                // les valeurs remplies par l'app ont un point : on montre la virgule du français
                value={i18n.language.startsWith('fr') ? (set.values[f] ?? '').replace('.', ',') : (set.values[f] ?? '')}
                onChangeText={(v) => setValue(exercise.id, set.id, f, v.replace(/[^0-9.,]/g, ''))}
                placeholder={previous[f] ? formatNumber(Number(previous[f]), i18n.language) : '0'}
                placeholderTextColor={theme.ink2}
                keyboardType={whole ? 'number-pad' : 'decimal-pad'}
                inputMode={whole ? 'numeric' : 'decimal'}
                selectTextOnFocus
                onFocus={() => setFocused(f)}
                onBlur={() => setFocused((x) => (x === f ? null : x))}
                maxLength={7}
                accessibilityLabel={`${title}, ${t(`workout.fields.${f}`)}`}
                style={[styles.input, { color: theme.ink }]}
              />
              <Text tone="ink2" pointerEvents="none">
                {t(`workout.fields.${f}`).toLowerCase()}
              </Text>
            </View>
          );
        })}
      </View>

      <Button label={t(set.done ? 'workout.setKeep' : 'workout.validate')} onPress={validate} />
      {set.done ? (
        <Button
          variant="ghost"
          label={t('workout.setUndo')}
          onPress={() => {
            toggleDone(exercise.id, set.id);
            onClose();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, padding: Spacing.three, paddingTop: Spacing.one, gap: 12, marginVertical: 6 },
  title: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: TouchTarget - 4 },
  bar: { marginHorizontal: -Spacing.three, gap: 6 },
  center: { textAlign: 'center' },
  fields: { flexDirection: 'row', gap: 10 },
  field: { flex: 1, minWidth: 0, borderRadius: Radius.md + 2, borderWidth: 2, alignItems: 'center', paddingBottom: 8 },
  // le champ occupe toute la case : on peut toucher n'importe où
  input: {
    outlineStyle: 'solid', outlineWidth: 0, // le cadre du champ montre déjà qu'il est actif
    width: '100%',
    minWidth: 0,
    height: 54,
    textAlign: 'center',
    fontFamily: Fonts.display,
    fontSize: 36,
    paddingVertical: 0,
    paddingHorizontal: 4,
  },
});
