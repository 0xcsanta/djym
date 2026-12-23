import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing } from '@/constants/theme';
import { useWeight } from '@/hooks/use-weight';
import { parseNum } from '@/lib/parse-num';
import { fromUnit, toUnit } from '@/lib/units';
import { BAR_CHOICES, BAR_MAX } from '@/lib/workout-math';
import { useBar, useWorkout } from '@/lib/workout-store';

type Props = { exerciseId: string; visible: boolean; onClose: () => void };

/** Poids de la barre d'un exercice. Le choix est retenu pour les prochaines séances. */
export function BarSheet({ exerciseId, visible, onClose }: Props) {
  const { t } = useTranslation();
  const { unit } = useWeight();
  const bar = useBar(exerciseId);
  const choices = BAR_CHOICES[unit];
  const other = !choices.some((c) => c.weight === bar);
  const [text, setText] = useState('');
  const typed = parseNum(text);
  const valid = typed > 0 && typed <= BAR_MAX[unit];
  const pick = (weight: number) => {
    useWorkout.getState().setBar(exerciseId, fromUnit(weight, unit));
    setText('');
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('workout.bar.title')}>
      <Text tone="ink2" style={styles.intro}>
        {t('workout.bar.intro')}
      </Text>
      {choices.map((c) => (
        <SheetAction key={c.weight} label={`${c.weight} ${unit}`} hint={t(`workout.bar.${c.kind}`)} selected={c.weight === bar} onPress={() => pick(c.weight)} />
      ))}
      <View style={styles.other}>
        <View style={styles.field}>
          <TextField
            label={t('workout.bar.other', { unit })}
            value={text}
            placeholder={other ? String(toUnit(fromUnit(bar, unit), unit)) : undefined}
            onChangeText={(v) => setText(v.replace(/[^0-9.,]/g, '').slice(0, 5))}
            keyboardType="decimal-pad"
            inputMode="decimal"
            returnKeyType="done"
            onSubmitEditing={() => valid && pick(typed)}
            error={typed > BAR_MAX[unit] ? t('workout.bar.max', { n: BAR_MAX[unit], unit }) : null}
          />
        </View>
        <Button label={t('workout.bar.use')} disabled={!valid} onPress={() => pick(typed)} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  intro: { paddingHorizontal: PagePadding, paddingBottom: Spacing.one },
  other: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingTop: Spacing.two, paddingBottom: Spacing.two },
  field: { flex: 1 },
});
