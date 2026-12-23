import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { GymArt } from '@/components/ui/gym-art';
import { PictureChoice, PictureChoices } from '@/components/ui/picture-choice';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing } from '@/constants/theme';
import { KCAL_MARGIN, macroKcal, minKcal, NUTRITION_GOALS, useNutrition, type TargetInput, type Targets, type Totals } from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';
import { formatNumber } from '@/lib/workout-math';

type Props = {
  visible: boolean;
  onClose: () => void;
  target: Targets | null;
  /** ce qui sert au calcul, pour connaître le minimum à respecter */
  input: TargetInput;
  eaten: number;
};

/** Objectif du jour : calculé par djym, ou les chiffres de son propre programme. */
export function NutritionGoalSheet({ visible, onClose, target, input, eaten }: Props) {
  const { t, i18n } = useTranslation();
  const goal = useNutrition((s) => s.goal);
  const own = useNutrition((s) => s.own);
  const useOwn = useNutrition((s) => s.useOwn);
  const [typing, setTyping] = useState(false);
  const fmt = (n: number) => formatNumber(Math.round(n), i18n.language);
  const close = () => {
    onClose();
    setTyping(false);
  };

  if (typing)
    return (
      <Sheet visible={visible} onClose={close} onBack={() => setTyping(false)} title={t('nutrition.goals.own')}>
        <OwnNumbers start={own ?? target} floor={minKcal(input)} onDone={close} />
      </Sheet>
    );

  return (
    <Sheet visible={visible} onClose={close} title={t('nutrition.goals.title')}>
      {target ? (
        <Text tone="ink2" style={styles.top}>
          {t('nutrition.goals.day', { eaten: fmt(eaten), low: fmt(target.low), high: fmt(target.high) })}
        </Text>
      ) : null}
      <PictureChoices inset>
        {NUTRITION_GOALS.map((g) => (
          <PictureChoice
            key={g}
            figure={<GymArt name={g} size={72} />}
            label={t(`nutrition.goals.${g}`)}
            hint={t(`nutrition.goals.${g}Hint`)}
            selected={!useOwn && g === goal}
            onPress={() => {
              useNutrition.getState().setGoal(g);
              close();
            }}
          />
        ))}
        <PictureChoice
          figure={<GymArt name="target" size={72} />}
          label={t('nutrition.goals.own')}
          hint={useOwn && own ? t('nutrition.goals.ownNow', { kcal: fmt(own.kcal), p: fmt(own.protein), c: fmt(own.carbs), f: fmt(own.fat) }) : t('nutrition.goals.ownHint')}
          selected={useOwn}
          onPress={() => setTyping(true)}
        />
      </PictureChoices>
      <View style={styles.note}>
        <Text variant="caption" tone="ink2">
          {[
            input.age !== null && input.age < 18 ? t('nutrition.goals.minor') : null,
            t('nutrition.goals.margin', { n: KCAL_MARGIN }),
            useOwn ? null : t('nutrition.goals.how', { p: goal === 'lose' ? 2 : 1.6 }),
            t('nutrition.disclaimer'),
          ]
            .filter(Boolean)
            .join(' ')}
        </Text>
      </View>
    </Sheet>
  );
}

const FIELDS = ['kcal', 'protein', 'carbs', 'fat'] as const;
type FieldName = (typeof FIELDS)[number];
const MAX: Record<FieldName, number> = { kcal: 10000, protein: 1000, carbs: 1500, fat: 1000 };

/** Calories et grammes tapés à la main, préremplis avec l'objectif en cours. */
function OwnNumbers({ start, floor, onDone }: { start: Totals | null; floor: number; onDone: () => void }) {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState<Record<FieldName, string>>(() => {
    const of = (k: FieldName) => (start ? String(Math.round(start[k])) : '');
    return { kcal: of('kcal'), protein: of('protein'), carbs: of('carbs'), fat: of('fat') };
  });
  const fmt = (n: number) => formatNumber(n, i18n.language);
  const value = { kcal: parseNum(text.kcal), protein: parseNum(text.protein), carbs: parseNum(text.carbs), fat: parseNum(text.fat) };
  const filled = FIELDS.every((k) => value[k] >= 0 && value[k] <= MAX[k]);
  const low = value.kcal < floor;
  // 4 kcal par gramme de protéines et de glucides, 9 par gramme de lipides : on prévient si ça ne colle pas
  const fromMacros = Math.round(macroKcal(value));
  const apart = filled && Math.abs(fromMacros - value.kcal) > Math.max(50, value.kcal * 0.05);

  const field = (k: FieldName) => (
    <TextField
      key={k}
      label={k === 'kcal' ? t('nutrition.goals.ownKcal') : t('nutrition.goals.ownGrams', { macro: t(`nutrition.macros.${k}`) })}
      value={text[k]}
      onChangeText={(v) => setText((s) => ({ ...s, [k]: v.replace(/[^0-9]/g, '').slice(0, k === 'kcal' ? 5 : 4) }))}
      keyboardType="number-pad"
      inputMode="numeric"
      selectTextOnFocus
      // le minimum ne s'affiche qu'une fois le nombre assez long pour être fini
      error={k === 'kcal' && low && text.kcal.length > 2 ? t('nutrition.goals.ownFloor', { n: fmt(floor) }) : null}
    />
  );

  return (
    <View style={styles.body}>
      <Text tone="ink2">{t('nutrition.goals.ownIntro')}</Text>
      {field('kcal')}
      <View style={styles.macros}>
        {(['protein', 'carbs', 'fat'] as const).map((k) => (
          <View key={k} style={styles.macro}>
            {field(k)}
          </View>
        ))}
      </View>
      {apart ? (
        <View>
          <Text variant="label" tone="warmup" accessibilityLiveRegion="polite">
            {t('nutrition.goals.ownApart', { n: fmt(fromMacros) })}
          </Text>
          {fromMacros >= floor && fromMacros <= MAX.kcal ? (
            <Button variant="ghost" label={t('nutrition.goals.ownMatch', { n: fmt(fromMacros) })} onPress={() => setText((s) => ({ ...s, kcal: String(fromMacros) }))} />
          ) : null}
        </View>
      ) : null}
      <Button
        label={t('nutrition.goals.ownSave')}
        disabled={!filled || low}
        onPress={() => {
          useNutrition.getState().setOwn(value);
          onDone();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  note: { padding: PagePadding },
  body: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  macros: { flexDirection: 'row', gap: 10 },
  macro: { flex: 1, minWidth: 0 },
});
