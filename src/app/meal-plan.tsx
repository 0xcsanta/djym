import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { CoachScreen } from '@/components/coach/coach-screen';
import { HealthConsentCard } from '@/components/health/health-consent-card';
import { AddFoodSheet } from '@/components/nutrition/add-food-sheet';
import { ServingStepper } from '@/components/nutrition/serving-stepper';
import { RecipeFigure } from '@/components/nutrition/recipe-art';
import { WeekChoice } from '@/components/nutrition/week-choice';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { IconButton } from '@/components/ui/page';
import { Sheet } from '@/components/ui/sheet';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing, TouchTarget } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTargets } from '@/hooks/use-targets';
import { useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { addDays } from '@/lib/feed';
import { catalog, catalogId, halves, usePlanRecipes } from '@/lib/meal-catalog';
import {
  byMeal,
  dayName,
  resolveDish,
  sameDish,
  servings,
  useMealPlan,
  usePlanItems,
  weekDays,
  type NewPlanItem,
  type PlanItem,
} from '@/lib/meal-plan';
import { kcalStatus, localDay, portion, sum } from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';
import { useRecipes, type Recipe } from '@/lib/recipes';

/** Repas de la semaine : on place ses recettes et ses aliments sur les jours à venir. */
export default function MealPlanScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const recipes = usePlanRecipes(userId);
  const items = usePlanItems(userId);
  const target = useTargets(userId);
  const now = useNow(60000);
  const today = localDay(new Date(now));
  const [next, setNext] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [editing, setEditing] = useState<NewPlanItem | null>(null);
  const [emptying, setEmptying] = useState(false);

  // écran ouvert directement : le profil n'est peut-être pas encore chargé
  useEffect(() => {
    if (userId) void useAccount.getState().load(userId);
  }, [userId]);

  useEffect(() => {
    if (userId && consented) void useRecipes.getState().load(userId);
  }, [userId, consented]);

  if (!userId || !consented)
    return (
      <CoachScreen title={t('nutrition.plan.title')} intro={t('nutrition.plan.intro')} fallback="/nutrition">
        <HealthConsentCard userId={userId} />
      </CoachScreen>
    );

  const days = weekDays(new Date(now), next).filter((d) => d >= today);
  const thisWeek = weekDays(new Date(now), false);
  const known = items.filter((it) => resolveDish(it, recipes));
  const last = known.filter((it) => thisWeek.includes(it.day));
  const canCopy = next && last.length > 0 && !known.some((it) => days.includes(it.day));
  const label = (day: string) => dayName(day, i18n.language);
  const pending = known.filter((it) => days.includes(it.day) && !it.done);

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
      intro={known.length ? undefined : t('nutrition.plan.intro')}
      fallback="/nutrition"
      footer={
        <Button label={t('nutrition.shopping.title')} onPress={() => router.push(next ? '/shopping-list?week=next' : '/shopping-list')} />
      }>
      <WeekChoice next={next} onChange={setNext} />
      <Rows card>
        <Row
          leading={<RecipeFigure name="rice" size={40} />}
          label={t('nutrition.catalog.title')}
          hint={t('nutrition.catalog.hint', { n: catalog('fr').length })}
          onPress={() => router.push('/meals')}
        />
        <Row
          leading={<RecipeFigure name="stew" size={40} />}
          label={t('nutrition.week.title')}
          hint={t('nutrition.week.hint')}
          onPress={() => router.push(next ? '/meal-week?week=next' : '/meal-week')}
        />
      </Rows>
      {canCopy ? <Button variant="secondary" label={t('nutrition.plan.copy')} onPress={copyWeek} /> : null}

      {days.map((day) => {
        const list = known.filter((it) => it.day === day).sort(byMeal);
        const totals = sum(list.map((it) => portion(resolveDish(it, recipes)!, it.grams)));
        const status = target && list.length ? kcalStatus(totals.kcal, target) : null;
        return (
          <View key={day}>
            <View style={styles.head}>
              <Text variant="heading" accessibilityRole="header" style={styles.flex}>
                {day === today ? t('nutrition.today') : label(day)}
              </Text>
              {list.length ? (
                <Text variant="label" tone={status === 'over' ? 'danger' : 'ink2'}>
                  {t('nutrition.kcal', { n: Math.round(totals.kcal) })}
                  {status === 'over' ? `, ${t('nutrition.plan.over')}` : ''}
                </Text>
              ) : null}
              <IconButton
                icon="add"
                size={24}
                tone="accentText"
                label={t('nutrition.plan.addTo', { day: label(day) })}
                onPress={() => setAdding(day)}
              />
            </View>
            {list.map((it) => (
              <SwipeToDelete key={it.id} kind="planned" name={resolveDish(it, recipes)?.name ?? ''} onDelete={() => useMealPlan.getState().remove([it.id])}>
                <PlanRow item={it} recipes={recipes} onPress={() => setEditing(it)} />
              </SwipeToDelete>
            ))}
          </View>
        );
      })}

      {pending.length > 4 ? <Button variant="ghost" label={t('nutrition.week.empty')} onPress={() => setEmptying(true)} /> : null}
      <Text variant="caption" tone="ink2">
        {t('nutrition.plan.local')}
      </Text>

      <Sheet visible={emptying} onClose={() => setEmptying(false)} title={t('nutrition.week.empty')}>
        <View style={styles.sheet}>
          <Text tone="ink2">{t('nutrition.week.emptyAsk', { count: pending.length })}</Text>
          <Button
            variant="danger"
            label={t('nutrition.week.emptyYes')}
            onPress={() => {
              useMealPlan.getState().remove(pending.map((it) => it.id));
              setEmptying(false);
            }}
          />
          <Button variant="secondary" label={t('nutrition.week.emptyNo')} onPress={() => setEmptying(false)} />
        </View>
      </Sheet>

      {adding ? (
        <AddFoodSheet
          userId={userId}
          title={t('nutrition.plan.addTo', { day: label(adding) })}
          onClose={() => setAdding(null)}
          onCatalog={() => {
            setAdding(null);
            router.push({ pathname: '/meals', params: { day: adding } });
          }}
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
  const dish = resolveDish(item, recipes);
  if (!dish) return null;
  const parts = servings(item, item.grams, recipes);
  return (
    <Row
      label={dish.name}
      hint={`${t(`nutrition.meals.${item.meal}`)}, ${parts ? t('nutrition.catalog.parts', { count: parts, n: halves(parts) }) : t('nutrition.grams', { n: Math.round(item.grams) })}`}
      value={item.done ? t('nutrition.plan.eaten') : t('nutrition.kcal', { n: Math.round(portion(dish, item.grams).kcal) })}
      valueTone={item.done ? 'okText' : 'ink2'}
      onPress={onPress}
    />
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
  const router = useRouter();
  const [text, setText] = useState(String(item.grams));
  const dish = resolveDish(item, recipes);
  const grams = parseNum(text);
  const valid = grams > 0 && grams <= 5000;
  const same = items.filter((it) => days.includes(it.day) && !it.done && sameDish(it, item));
  const short = (day: string) =>
    new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: 'numeric' }).format(new Date(`${day}T12:00:00`));

  // recette du catalogue : on règle des parts, pas des grammes
  const parts = valid ? servings(item, grams, recipes) : null;
  const one = recipes.find((r) => r.id === item.recipeId)?.cookedGrams ?? 0;
  const slug = catalogId(item.recipeId);
  const setAmount = (g: number) =>
    useMealPlan.getState().setGrams(
      same.map((it) => it.id),
      g,
    );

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
            <Choice key={d} label={short(d)} role="checkbox" selected={same.some((it) => it.day === d)} onPress={() => toggle(d)} />
          ))}
        </View>
        {parts ? (
          <ServingStepper
            parts={parts}
            onChange={(n) => {
              setText(String(n * one));
              setAmount(n * one);
            }}
          />
        ) : (
        <TextField
          label={t('nutrition.plan.perMeal')}
          value={text}
          onChangeText={(s) => {
            const clean = s.replace(/[^0-9.,]/g, '').slice(0, 6);
            setText(clean);
            const g = parseNum(clean);
            if (g > 0 && g <= 5000) setAmount(g);
          }}
          keyboardType="decimal-pad"
          inputMode="decimal"
          error={valid ? null : t('nutrition.plan.badGrams')}
        />
        )}
        <Button label={t('nutrition.plan.ok')} disabled={!valid} onPress={onClose} />
        {slug ? (
          <Button
            variant="secondary"
            label={t('nutrition.catalog.open')}
            onPress={() => {
              onClose();
              router.push({ pathname: '/meal/[id]', params: { id: slug } });
            }}
          />
        ) : null}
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
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: TouchTarget, marginRight: -10 },
  sheet: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
