import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { halves, usePlanRecipes } from '@/lib/meal-catalog';
import { resolveDish, servings, useMealPlan, usePlanItems, type PlanItem } from '@/lib/meal-plan';
import { portion, useNutrition, type Meal, type Per100 } from '@/lib/nutrition';

type Props = { userId: string; day: string; meal: Meal; onNotice: (text: string, error: boolean) => void };

/** Dans le journal : ce qui était prévu à ce repas et pas encore mangé. Un geste l'ajoute au journal. */
export function PlannedMeals({ userId, day, meal, onNotice }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const recipes = usePlanRecipes(userId);
  const items = usePlanItems(userId).filter((it) => it.day === day && it.meal === meal && !it.done);
  const [busy, setBusy] = useState(false);

  const eat = async (it: PlanItem, dish: Per100 & { name: string }) => {
    if (busy) return;
    setBusy(true);
    // recette du catalogue : comptée en parts, son poids cuit n'est pas connu
    const parts = servings(it, it.grams, recipes);
    const name = parts && parts !== 1 ? `${dish.name} (${t('nutrition.catalog.parts', { count: parts, n: halves(parts) })})` : dish.name;
    const res = await useNutrition.getState().add(userId, [
      { eatenOn: day, meal, name, grams: parts ? null : it.grams, ...portion(dish, it.grams), source: 'manual', foodCode: null, barcode: null },
    ]);
    setBusy(false);
    if (res.ok) useMealPlan.getState().setDone(it.id);
    onNotice(
      t(res.ok ? 'nutrition.saved' : res.error === 'limit' ? 'nutrition.limit' : res.error === 'consent' ? 'consent.required' : 'nutrition.offline'),
      !res.ok,
    );
  };

  return items.map((it) => {
    const dish = resolveDish(it, recipes);
    if (!dish) return null;
    const parts = servings(it, it.grams, recipes);
    const kcal = Math.round(portion(dish, it.grams).kcal);
    return (
      <View key={it.id} style={[styles.row, { borderTopColor: theme.line }]}>
        <View style={styles.flex}>
          <Text tone="ink2" numberOfLines={2}>
            {dish.name}
          </Text>
          <Text variant="caption" tone="ink2">
            {parts
              ? t('nutrition.catalog.planned', { parts: t('nutrition.catalog.parts', { count: parts, n: halves(parts) }), kcal })
              : t('nutrition.plan.planned', { n: Math.round(it.grams), kcal })}
          </Text>
        </View>
        <Pressable
          onPress={() => eat(it, dish)}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={t('nutrition.plan.eatLabel', { name: dish.name })}
          style={[styles.eat, { backgroundColor: theme.surface2, opacity: busy ? 0.5 : 1 }]}>
          <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.bold }}>
            {t('nutrition.plan.eat')}
          </Text>
        </Pressable>
      </View>
    );
  });
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderTopWidth: 1, paddingVertical: 6 },
  eat: { minHeight: TouchTarget, paddingHorizontal: Spacing.three, borderRadius: Radius.md, justifyContent: 'center' },
});
