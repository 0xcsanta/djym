import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { CoachScreen } from '@/components/coach/coach-screen';
import { HealthConsentCard } from '@/components/health/health-consent-card';
import { AddFoodSheet } from '@/components/nutrition/add-food-sheet';
import { WeekChoice } from '@/components/nutrition/week-choice';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Fonts, Spacing, TouchTarget } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTargets } from '@/hooks/use-targets';
import { useTheme } from '@/hooks/use-theme';
import { useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { addDays } from '@/lib/feed';
import { byMeal, dayName, resolveDish, sameDish, useMealPlan, usePlanItems, weekDays, type NewPlanItem, type PlanItem } from '@/lib/meal-plan';
import { kcalStatus, localDay, portion, sum } from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';
import { useRecipes, useUserRecipes, type Recipe } from '@/lib/recipes';

/** Repas de la semaine : on place ses recettes et ses aliments sur les jours à venir. */
export default function MealPlanScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const recipes = useUserRecipes(userId);
  const items = usePlanItems(userId);
  const target = useTargets(userId);
  const now = useNow(60000);
  const today = localDay(new Date(now));
  const [next, setNext] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [editing, setEditing] = useState<NewPlanItem | null>(null);

  // écran ouvert directement : le profil n'est peut-être pas encore chargé
  useEffect(() => {
    if (userId) void useAccount.getState().load(userId);
  }, [userId]);

  useEffect(() => {
    if (userId && consented) void useRecipes.getState().load(userId);
  }, [userId, consented]);

  if (!userId || !consented)
    return (
      <CoachScreen title={t('nutrition.plan.title')} intro={t('nutrition.plan.intro')}>
        <HealthConsentCard userId={userId} />
      </CoachScreen>
    );

  const days = weekDays(new Date(now), next).filter((d) => d >= today);
  const thisWeek = weekDays(new Date(now), false);
  const known = items.filter((it) => resolveDish(it, recipes));
  const last = known.filter((it) => thisWeek.includes(it.day));
  const canCopy = next && last.length > 0 && !known.some((it) => days.includes(it.day));
  const label = (day: string) => dayName(day, i18n.language);

  const copyWeek = () =>
    useMealPlan.getState().add(
      userId,
      last.map(({ day, recipeId, food, meal, grams }) => ({
        recipeId,
        food,
        meal,
        grams,
        day: localDay(addDays(new Date(`${day}T12:00:00`), 7)),
      })),
    );

  return (
    <CoachScreen
      title={t('nutrition.plan.title')}
      intro={t('nutrition.plan.intro')}
      footer={
        <Button
          label={t('nutrition.shopping.title')}
          icon={<Ionicons name="cart-outline" size={20} color={theme.onPrimary} />}
          onPress={() => router.push(next ? '/shopping-list?week=next' : '/shopping-list')}
        />
      }>
      <WeekChoice next={next} onChange={setNext} />
      {canCopy ? <Button variant="secondary" label={t('nutrition.plan.copy')} onPress={copyWeek} /> : null}

      {days.map((day) => {
        const list = known.filter((it) => it.day === day).sort(byMeal);
        const totals = sum(list.map((it) => portion(resolveDish(it, recipes)!, it.grams)));
        const status = target && list.length ? kcalStatus(totals.kcal, target) : null;
        return (
          <GlassCard key={day} style={styles.day}>
            <View style={styles.head}>
              <View style={styles.flex}>
                <Text variant="heading">
                  {day === today ? t('nutrition.today') : label(day)}
                </Text>
                {list.length ? (
                  <Text variant="caption" tone={status === 'over' ? 'danger' : status === 'in' ? 'okText' : 'ink2'}>
                    {t('nutrition.plan.dayTotal', { kcal: Math.round(totals.kcal), p: Math.round(totals.protein) })}
                    {status === 'in' ? ` · ${t('nutrition.inTarget')}` : status === 'over' ? ` · ${t('nutrition.plan.over')}` : ''}
                  </Text>
                ) : (
                  <Text variant="caption" tone="ink2">
                    {t('nutrition.plan.empty')}
                  </Text>
                )}
              </View>
              <Pressable
                onPress={() => setAdding(day)}
                accessibilityRole="button"
                accessibilityLabel={t('nutrition.plan.addTo', { day: label(day) })}
                style={[styles.add, { backgroundColor: theme.surface2 }]}>
                <Ionicons name="add" size={22} color={theme.accentText} />
              </Pressable>
            </View>
            {list.map((it) => (
              <PlanRow key={it.id} item={it} recipes={recipes} onPress={() => setEditing(it)} />
            ))}
          </GlassCard>
        );
      })}

      <Text variant="caption" tone="ink2">
        {t('nutrition.plan.local')}
      </Text>

      {adding ? (
        <AddFoodSheet
          userId={userId}
          title={t('nutrition.plan.addTo', { day: label(adding) })}
          onClose={() => setAdding(null)}
          onPlan={(item) => {
            const planned = { ...item, day: adding };
            useMealPlan.getState().add(userId, [planned]);
            setAdding(null);
            // plat prêt : on propose tout de suite de le remettre d'autres jours
            if (planned.recipeId && days.length > 1) setEditing(planned);
          }}
        />
      ) : null}

      {editing ? (
        <ItemSheet userId={userId} item={editing} days={days} items={known} recipes={recipes} onClose={() => setEditing(null)} />
      ) : null}
    </CoachScreen>
  );
}

function PlanRow({ item, recipes, onPress }: { item: PlanItem; recipes: Recipe[]; onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const dish = resolveDish(item, recipes);
  if (!dish) return null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { borderTopColor: theme.line, opacity: pressed ? 0.7 : 1 }]}>
      <View style={styles.flex}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {dish.name}
        </Text>
        <Text variant="caption" tone="ink2">
          {t(`nutrition.meals.${item.meal}`)} · {t('nutrition.grams', { n: Math.round(item.grams) })}
        </Text>
      </View>
      {item.done ? <Ionicons name="checkmark-circle" size={18} color={theme.okText} accessibilityLabel={t('nutrition.plan.eaten')} /> : null}
      <Text variant="label" style={{ fontFamily: Fonts.bold }}>
        {Math.round(portion(dish, item.grams).kcal)}
      </Text>
    </Pressable>
  );
}

/** Un plat prévu : sa quantité et les jours où il revient dans la semaine affichée. */
function ItemSheet({
  userId,
  item,
  days,
  items,
  recipes,
  onClose,
}: {
  userId: string;
  item: NewPlanItem;
  days: string[];
  items: PlanItem[];
  recipes: Recipe[];
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState(String(item.grams));
  const dish = resolveDish(item, recipes);
  const grams = parseNum(text);
  const valid = grams > 0 && grams <= 5000;
  const same = items.filter((it) => days.includes(it.day) && !it.done && sameDish(it, item));
  const short = (day: string) => new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: 'numeric' }).format(new Date(`${day}T12:00:00`));

  const toggle = (day: string) => {
    const there = same.filter((it) => it.day === day).map((it) => it.id);
    const plan = useMealPlan.getState();
    if (there.length) plan.remove(there);
    else {
      const { recipeId, food, meal } = item;
      plan.add(userId, [{ recipeId, food, meal, grams: valid ? grams : item.grams, day }]);
    }
  };

  return (
    <Sheet visible onClose={onClose} title={dish?.name ?? ''}>
      <View style={styles.sheet}>
        <Text variant="bodyStrong">{t('nutrition.plan.days', { meal: t(`nutrition.meals.${item.meal}`) })}</Text>
        <View style={styles.chips}>
          {days.map((d) => (
            <Choice key={d} label={short(d)} selected={same.some((it) => it.day === d)} onPress={() => toggle(d)} />
          ))}
        </View>
        <TextField
          label={t('nutrition.plan.perMeal')}
          value={text}
          onChangeText={(s) => {
            const clean = s.replace(/[^0-9.,]/g, '').slice(0, 6);
            setText(clean);
            const g = parseNum(clean);
            if (g > 0 && g <= 5000) useMealPlan.getState().setGrams(same.map((it) => it.id), g);
          }}
          keyboardType="decimal-pad"
          inputMode="decimal"
          error={valid ? null : t('nutrition.plan.badGrams')}
        />
        <Button label={t('nutrition.plan.ok')} disabled={!valid} onPress={onClose} />
        {same.length ? (
          <Button
            variant="ghost"
            label={t('nutrition.plan.removeAll')}
            onPress={() => {
              useMealPlan.getState().remove(same.map((it) => it.id));
              onClose();
            }}
          />
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  day: { gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  add: { width: TouchTarget, height: TouchTarget, borderRadius: TouchTarget / 2, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: TouchTarget, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two },
  sheet: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
