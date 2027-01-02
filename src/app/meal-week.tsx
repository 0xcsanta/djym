import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { HealthConsentCard } from '@/components/health/health-consent-card';
import { RecipeThumb } from '@/components/nutrition/recipe-photo';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { Row } from '@/components/ui/list';
import { IconButton } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { Spacing, TouchTarget } from '@/constants/theme';
import { useTargets } from '@/hooks/use-targets';
import { useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { catalogId, halves, useCatalog, usePlanRecipes } from '@/lib/meal-catalog';
import { dayName, resolveDish, useFavorites, useMealPlan, usePlanItems, weekDays } from '@/lib/meal-plan';
import { localDay, MEALS, portion, sum, type Meal, type Targets } from '@/lib/nutrition';
import { useRecipes } from '@/lib/recipes';
import { formatNumber } from '@/lib/workout-math';
import { buildWeek, SHARE, slotId, swapMeal, UNTIL, WEEK_FILTERS, type Proposed, type WeekFilter } from '@/lib/week-plan';

const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const roll = () => Math.random();

/** Semaine toute faite : on règle, on regarde, on change ce qui ne plaît pas, et tout part dans le planning. */
export default function MealWeekScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const target = useTargets(userId);

  // écran ouvert directement : le profil n'est peut-être pas encore chargé
  useEffect(() => {
    if (userId) void useAccount.getState().load(userId);
  }, [userId]);
  useEffect(() => {
    if (userId && consented) void useRecipes.getState().load(userId);
  }, [userId, consented]);

  if (userId && consented && target) return <Week userId={userId} target={target} />;
  return (
    <CoachScreen title={t('nutrition.week.title')} fallback="/meal-plan">
      {!userId || !consented ? (
        <HealthConsentCard userId={userId} />
      ) : (
        <>
          <Text tone="ink2">{t('nutrition.goals.missing')}</Text>
          {!account.heightCm || !account.birthYear ? (
            <Button variant="secondary" label={t('nutrition.goals.complete')} onPress={() => router.push('/onboarding?edit=1')} />
          ) : null}
          <Button variant="secondary" label={t('nutrition.goals.addWeight')} onPress={() => router.push('/body')} />
        </>
      )}
    </CoachScreen>
  );
}

function Week({ userId, target }: { userId: string; target: Targets }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { week: param } = useLocalSearchParams<{ week?: string }>();
  // l'heure d'ouverture : la proposition ne doit pas changer toute seule pendant qu'on la lit
  const [now] = useState(() => new Date());
  const [seed, setSeed] = useState(newSeed);
  const [meals, setMeals] = useState<Meal[]>(MEALS);
  const [filters, setFilters] = useState<WeekFilter[]>([]);
  /** repas changés à la main, et recettes déjà refusées pour chacun */
  const [swaps, setSwaps] = useState<Record<string, { now: Proposed; seen: string[] }>>({});
  const [stuck, setStuck] = useState(false);
  const recipes = usePlanRecipes(userId);
  const entries = useCatalog(userId);
  // semaine calculée avec les recettes telles qu'à l'ouverture : changer des quantités ne la refait pas
  const [base] = useState(entries);
  const items = usePlanItems(userId);
  const favorites = useFavorites(userId);
  const today = localDay(now);

  const input = useMemo(() => {
    const days = weekDays(now, param === 'next').filter((d) => d >= today);
    const taken = items.flatMap((it) => {
      const dish = days.includes(it.day) ? resolveDish(it, recipes) : null;
      return dish ? [{ day: it.day, meal: it.meal, recipe: catalogId(it.recipeId), name: dish.name, ...portion(dish, it.grams) }] : [];
    });
    return { all: base, days, meals, hour: days[0] === today ? now.getHours() : null, target, taken, filters, favorites, seed };
  }, [now, param, today, items, recipes, base, meals, target, filters, favorites, seed]);
  const built = useMemo(() => buildWeek(input), [input]);
  const week = built.map((p) => {
    const pick = swaps[slotId(p)]?.now ?? p;
    return { ...pick, entry: entries.find((e) => e.id === pick.entry.id) ?? pick.entry };
  });

  const change = (fn: () => void) => {
    fn();
    setSwaps({});
    setStuck(false);
  };
  const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

  const swap = (p: Proposed) => {
    const id = slotId(p);
    const seen = [...(swaps[id]?.seen ?? []), p.entry.id];
    const next = swapMeal(input, week, p, seen, roll());
    setStuck(!next);
    if (next) setSwaps((all) => ({ ...all, [id]: { now: next, seen } }));
  };

  const add = () => {
    useMealPlan.getState().add(
      userId,
      week.map((p) => ({ day: p.day, meal: p.meal, recipeId: p.entry.dish.id, food: null, grams: p.entry.dish.cookedGrams * p.parts })),
    );
    router.dismissTo('/meal-plan');
  };

  const dayTotals = (day: string) =>
    sum([
      ...input.taken.filter((x) => x.day === day),
      ...week.filter((p) => p.day === day).map((p) => portion(resolveDish({ recipeId: p.entry.dish.id, food: null }, recipes)!, p.entry.dish.cookedGrams * p.parts)),
    ]);
  const partial = input.hour !== null && input.hour >= UNTIL.breakfast && input.days.length > 1;
  const whole = partial ? input.days.slice(1) : input.days;
  const all = sum(whole.map(dayTotals));
  const free = MEALS.filter((m) => !meals.includes(m)).reduce((a, m) => a + SHARE[m], 0);
  const n = (x: number) => formatNumber(Math.round(x), i18n.language);
  const round = (x: number) => n(Math.round(x / 10) * 10);
  const low = whole.length > 0 && all.protein / whole.length < target.protein * (1 - free) * 0.85;

  return (
    <CoachScreen
      title={t('nutrition.week.title')}
      fallback="/meal-plan"
      footer={week.length ? <Button label={t('nutrition.catalog.add')} onPress={add} /> : null}>
      <Choices
        multi
        label={t('nutrition.week.meals')}
        items={MEALS.map((m) => ({ key: m, label: t(`nutrition.meals.${m}`) }))}
        selected={(m) => meals.includes(m)}
        // il en faut au moins un
        onSelect={(m) => change(() => setMeals((l) => (l.length === 1 && l[0] === m ? l : toggle(l, m))))}
      />
      <Choices
        multi
        label={t('nutrition.week.filters')}
        items={WEEK_FILTERS.map((f) => ({ key: f, label: t(`nutrition.week.${f}`) }))}
        selected={(f) => filters.includes(f)}
        onSelect={(f) => change(() => setFilters((l) => toggle(l, f)))}
      />

      {week.length ? (
        <>
          <View style={styles.summary}>
            <Text variant="heading">
              {t('nutrition.week.average', { kcal: round(all.kcal / whole.length), p: n(all.protein / whole.length) })}
            </Text>
            <Text tone="ink2">{t('nutrition.week.goal', { kcal: n(target.kcal), p: n(target.protein) })}</Text>
            {free > 0 ? <Text tone="ink2">{t('nutrition.week.reserved', { kcal: round(target.kcal * free) })}</Text> : null}
            {low ? <Text tone="ink2">{t('nutrition.week.lowProtein')}</Text> : null}
            {favorites.length ? <Text tone="ink2">{t('nutrition.week.favorites')}</Text> : null}
            {partial ? (
              <Text variant="caption" tone="ink2">
                {t('nutrition.week.today')}
              </Text>
            ) : null}
          </View>
          <Button variant="secondary" label={t('nutrition.week.again')} onPress={() => change(() => setSeed(newSeed()))} />
          {stuck ? (
            <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
              {t('nutrition.week.noSwap')}
            </Text>
          ) : null}
        </>
      ) : (
        <Text tone="ink2">{t(built.length === 0 && filters.length ? 'nutrition.week.none' : 'nutrition.week.full')}</Text>
      )}

      {week.length
        ? input.days.map((day, i) => {
            const rows = [
              ...input.taken.filter((x) => x.day === day).map((x) => ({ meal: x.meal, taken: x, pick: null })),
              ...week.filter((p) => p.day === day).map((p) => ({ meal: p.meal, taken: null, pick: p })),
            ].sort((a, b) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal));
            if (!rows.length) return null;
            const eve = week.find((p) => p.day === input.days[i - 1] && p.meal === 'dinner');
            return (
              <View key={day}>
                <View style={styles.head}>
                  <Text variant="heading" accessibilityRole="header" style={styles.flex}>
                    {day === today ? t('nutrition.today') : dayName(day, i18n.language)}
                  </Text>
                  <Text variant="label" tone="ink2">
                    {t('nutrition.kcal', { n: n(dayTotals(day).kcal) })}
                  </Text>
                </View>
                {rows.map(({ meal, taken, pick }, j) => {
                  const name = t(`nutrition.meals.${meal}`);
                  if (taken)
                    return <Row key={`taken${j}`} label={taken.name} hint={t('nutrition.week.already', { meal: name, kcal: n(taken.kcal) })} />;
                  if (!pick) return null;
                  const hint = t('nutrition.week.row', {
                    meal: name,
                    parts: t('nutrition.catalog.parts', { count: pick.parts, n: halves(pick.parts) }),
                    kcal: n(pick.entry.totals.kcal * pick.parts),
                  });
                  const leftover = meal === 'lunch' && pick.entry.recipe.prep && eve?.entry.id === pick.entry.id;
                  return (
                    // deux boutons côte à côte : la recette, et en changer
                    <View key={meal} style={styles.meal}>
                      <View style={styles.flex}>
                        <Row
                          leading={<RecipeThumb key={pick.entry.id} recipe={pick.entry.recipe} size={52} />}
                          label={pick.entry.name}
                          hint={leftover ? `${hint}\n${t('nutrition.week.leftover')}` : hint}
                          trailing={null}
                          onPress={() => router.push({ pathname: '/meal/[id]', params: { id: pick.entry.id } })}
                        />
                      </View>
                      <IconButton icon="refresh" size={22} tone="ink2" label={t('nutrition.week.swap', { name: pick.entry.name })} onPress={() => swap(pick)} />
                    </View>
                  );
                })}
              </View>
            );
          })
        : null}
    </CoachScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  summary: { gap: 6 },
  meal: { flexDirection: 'row', alignItems: 'center', marginRight: -10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: TouchTarget },
});
