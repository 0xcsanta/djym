import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { NumberInput } from '@/components/ui/number-input';
import { Text } from '@/components/ui/text';
import { Barbell } from '@/components/workout/barbell';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useDoubtText } from '@/hooks/use-doubt-text';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { primeBeep } from '@/lib/beep';
import { askedNow, justAsked } from '@/lib/set-doubt';
import { toUnit } from '@/lib/units';
import { formatNumber, parseNumber, platesPerSide } from '@/lib/workout-math';
import { FIELDS, isComplete, setDoubt, useBar, useWorkout, type Field, type Values, type WorkoutExercise, type WorkoutSet } from '@/lib/workout-store';

type Props = {
  exercise: WorkoutExercise;
  set: WorkoutSet;
  /** « Série 3 sur 4 » */
  title: string;
  previous: Values;
  /** toucher le titre : type de série, supprimer */
  onOptions: () => void;
  onValidated: () => void;
  /** choisir le poids de la barre */
  onBar: () => void;
  /** série déjà faite, rouverte pour la corriger */
  onClose: () => void;
};

/** La série à faire, en grand : les disques à mettre, la charge, les répétitions, et un seul bouton. */
export function SetCard({ exercise, set, title, previous, onOptions, onValidated, onBar, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { unit, number } = useWeight();
  const { setValue, toggleDone } = useWorkout.getState();
  const [missing, setMissing] = useState(false);
  // chiffre surprenant déjà signalé : un deuxième appui le confirme
  const [asked, setAsked] = useState<{ values: string; at: number } | null>(null);
  const history = useWorkout((s) => s.history[exercise.exerciseId]);
  const doubtText = useDoubtText();
  const [focused, setFocused] = useState<Field | null>(null);
  const fields = FIELDS[exercise.tracking];
  const kg = parseNumber(set.values.weight) ?? parseNumber(previous.weight);
  const load = kg === null ? 0 : toUnit(kg, unit);
  const bar = useBar(exercise.exerciseId);
  const barbell = exercise.equipment === 'barbell' && exercise.tracking === 'weight_reps';
  const loaded = barbell && load >= bar ? platesPerSide(load, unit, bar) : null;
  const plates = loaded?.plates;
  const fieldName = (f: Field) => (f === 'weight' ? unit : t(`workout.fields.${f}`));
  const platesText = plates
    ? plates.length
      ? t(loaded?.exact ? 'workout.plates' : 'workout.platesAbout', { plates: plates.map((p) => formatNumber(p, i18n.language)).join(' + '), unit })
      : t('workout.platesNone')
    : load > 0
      ? t('workout.bar.under')
      : undefined;

  const typed = JSON.stringify(set.values);
  const doubt = asked?.values === typed ? setDoubt(exercise, set.id, set.values, history) : null;
  const question = doubt ? doubtText(doubt) : null;

  const validate = () => {
    primeBeep(); // le son de fin de repos doit être autorisé par un geste (iOS)
    const found = setDoubt(exercise, set.id, set.values, history);
    if (found && (found.max !== null || asked?.values !== typed || justAsked(asked.at))) {
      if (asked?.values !== typed) setAsked({ values: typed, at: askedNow() });
      return;
    }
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

      {barbell ? (
        <View style={styles.bar}>
          {plates ? <Barbell plates={plates} unit={unit} scale={0.62} /> : null}
          <View style={styles.load}>
            {platesText ? (
              <Text variant="caption" tone="ink2">
                {platesText}
              </Text>
            ) : null}
            <Pressable
              onPress={onBar}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityHint={t('workout.bar.title')}
              style={({ pressed }) => [styles.chip, { backgroundColor: theme.ghost }, pressed && { opacity: 0.6 }]}>
              <Text variant="caption" style={styles.chipText}>
                {t('workout.bar.of', { weight: `${formatNumber(bar, i18n.language)} ${unit}` })}
              </Text>
              <Ionicons name="chevron-down" size={13} color={theme.ink} />
            </Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.fields}>
        {fields.map((f: Field) => {
          const whole = f === 'reps' || f === 'seconds';
          // 0 kg est une vraie charge (poids du corps), 0 répétition n'en est pas une
          const value = parseNumber(set.values[f]);
          const empty = missing && (f === 'weight' ? value === null : !value) && !previous[f];
          return (
            <View key={f} style={[styles.field, { backgroundColor: theme.bg, borderColor: empty ? theme.danger : focused === f ? theme.active : 'transparent' }]}>
              <NumberInput
                key={set.id}
                value={set.values[f]}
                onChange={(v) => setValue(exercise.id, set.id, f, v)}
                unit={f === 'weight' ? unit : undefined}
                whole={whole}
                placeholder={!previous[f] ? '0' : f === 'weight' ? number(Number(previous[f])) : formatNumber(Number(previous[f]), i18n.language)}
                placeholderTextColor={theme.ink2}
                selectTextOnFocus
                onFocus={() => setFocused(f)}
                onBlur={() => setFocused((x) => (x === f ? null : x))}
                accessibilityLabel={`${title}, ${fieldName(f)}`}
                style={[styles.input, { color: theme.ink }]}
              />
              <Text tone="ink2" pointerEvents="none">
                {fieldName(f).toLowerCase()}
              </Text>
            </View>
          );
        })}
      </View>

      {question ? (
        <Text style={styles.question} accessibilityLiveRegion="polite">
          {question.message}
        </Text>
      ) : null}
      <Button label={question?.confirm ?? t(set.done ? 'workout.setKeep' : 'workout.validate')} onPress={validate} />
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
  load: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 10, rowGap: 6, paddingHorizontal: Spacing.three },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, paddingLeft: 12, paddingRight: 9, borderRadius: Radius.pill },
  chipText: { fontFamily: Fonts.semibold },
  question: { textAlign: 'center' },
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
