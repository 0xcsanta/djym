import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { CoachScreen } from '@/components/coach/coach-screen';
import { HealthConsentCard } from '@/components/health/health-consent-card';
import { fmtGrams, GramsLine } from '@/components/nutrition/ingredient-lines';
import { RecipeFigure } from '@/components/nutrition/recipe-art';
import { RecipePhoto } from '@/components/nutrition/recipe-photo';
import { ServingStepper } from '@/components/nutrition/serving-stepper';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { Row, Rows } from '@/components/ui/list';
import { IconButton } from '@/components/ui/page';
import { Sheet } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, MacroColors, PagePadding, Radius, Spacing } from '@/constants/theme';
import type { IngredientKey } from '@/constants/meal-ingredients';
import { MEAL_PHOTOS } from '@/constants/meal-photos';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { appLang, cookTime, defaultMeal, halves, tweakOf, unitCount, useCatalog, withTweak, type CatalogEntry } from '@/lib/meal-catalog';
import { sameDish, useFavorites, useMealPlan, usePlanItems, weekDays } from '@/lib/meal-plan';
import { localDay, MEALS } from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';

/** Une recette du catalogue : valeurs, ingrédients, préparation, et ajout à la semaine. */
export default function MealScreen() {
  const { t } = useTranslation();
  const { id, day } = useLocalSearchParams<{ id: string; day?: string }>();
  const entry = useCatalog(useAuth().session?.user.id).find((e) => e.id === id);
  if (!entry) return <CoachScreen title={t('nutrition.catalog.title')} intro={t('nutrition.catalog.missing')} fallback="/meals" />;
  return <Recipe key={entry.id} entry={entry} day={day} />;
}

function Recipe({ entry, day }: { entry: CatalogEntry; day?: string }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const [parts, setParts] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [noPhoto, setNoPhoto] = useState(!MEAL_PHOTOS[entry.id]);
  /** quantités en cours de changement, telles que tapées, pour le nombre de parts affiché */
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const { recipe } = entry;
  const keys = Object.keys(recipe.items) as IngredientKey[];
  const userId = useAuth().session?.user.id;
  const favorite = useFavorites(userId).includes(entry.id);
  const partsText = t('nutrition.catalog.parts', { count: parts, n: halves(parts) });

  const startEdit = () => setDraft(Object.fromEntries(keys.map((k, i) => [k, fmtGrams(entry.dish.items[i].grams * parts)])));
  // un champ pas touché garde sa valeur exacte, pas celle arrondie à l'écran
  const typed = keys.map((k, i) => {
    const { grams } = entry.dish.items[i];
    return !draft || draft[k] === fmtGrams(grams * parts) ? grams : parseNum(draft[k]) / parts;
  });
  const valid = typed.every((g) => g >= 0 && g * parts <= 5000) && typed.some((g) => g > 0);
  const edited = Object.fromEntries(keys.map((k, i) => [k, typed[i] >= 0 ? typed[i] : 0]));
  const shown = draft ? withTweak(entry, appLang(i18n.language), edited) : entry;
  const { totals } = shown;

  const saveTweak = (next: CatalogEntry, tweak: ReturnType<typeof tweakOf>) => {
    if (!userId) return;
    useMealPlan.getState().setTweak(userId, entry.dish.id, tweak, next.dish.cookedGrams / entry.dish.cookedGrams);
    setDraft(null);
  };

  const amount = (key: IngredientKey, grams: number) => {
    const weight = t('nutrition.grams', { n: Math.round(grams) });
    const u = unitCount(key, grams);
    if (!u) return weight;
    const n = halves(u.n);
    return `${u.unit === 'piece' ? n : t(`nutrition.catalog.units.${u.unit}`, { count: u.n, n })} (${weight})`;
  };

  return (
    <CoachScreen
      title={entry.name}
      fallback="/meals"
      right={
        userId ? (
          <IconButton
            icon={favorite ? 'heart' : 'heart-outline'}
            tone={favorite ? 'accentText' : 'ink'}
            label={t(favorite ? 'nutrition.catalog.unfavorite' : 'nutrition.catalog.favorite')}
            onPress={() => useMealPlan.getState().toggleFavorite(userId, entry.id)}
          />
        ) : null
      }
      footer={
        draft ? (
          <>
            <Text variant="label" accessibilityLiveRegion="polite" style={styles.total}>
              {t('nutrition.kcal', { n: Math.round(totals.kcal * parts) })},{' '}
              {t('nutrition.macroShort', {
                p: Math.round(totals.protein * parts),
                c: Math.round(totals.carbs * parts),
                f: Math.round(totals.fat * parts),
              }).toLowerCase()}
            </Text>
            <Button label={t('nutrition.catalog.saveAmounts')} disabled={!valid} onPress={() => saveTweak(shown, tweakOf(recipe, edited))} />
            <Button variant="ghost" label={t('workout.cancel')} onPress={() => setDraft(null)} />
          </>
        ) : (
          <>
            {added ? (
              <Text variant="label" tone="okText" accessibilityLiveRegion="polite">
                {t('nutrition.catalog.added')}
              </Text>
            ) : null}
            <Button
              label={t(added ? 'nutrition.catalog.week' : 'nutrition.catalog.add')}
              onPress={() => (added ? router.dismissTo('/meal-plan') : setAdding(true))}
            />
          </>
        )
      }>
      {noPhoto ? null : <RecipePhoto recipe={recipe} onError={() => setNoPhoto(true)} />}
      <View style={styles.head}>
        {noPhoto ? <RecipeFigure name={recipe.art} size={92} /> : null}
        <View style={styles.flex}>
          <Text variant="hero">{Math.round(totals.kcal * parts)}</Text>
          <Text tone="ink2">{t('nutrition.catalog.forParts', { parts: partsText })}</Text>
          <Text variant="label" tone="ink2">
            {cookTime(t, recipe.min)}
          </Text>
        </View>
      </View>

      <View style={styles.macros}>
        {(['protein', 'carbs', 'fat'] as const).map((k) => (
          <View key={k} style={styles.flex}>
            <View style={[styles.mark, { backgroundColor: MacroColors[k] }]} />
            <Text variant="bodyStrong">{t('nutrition.grams', { n: Math.round(totals[k] * parts) })}</Text>
            <Text variant="caption" tone="ink2">
              {t(`nutrition.macros.${k}`)}
            </Text>
          </View>
        ))}
      </View>

      {draft ? null : (
        <ServingStepper
          parts={parts}
          onChange={(n) => {
            setParts(n);
            setAdded(false);
          }}
        />
      )}

      <View style={styles.block}>
        {draft ? (
          <View>
            <Text variant="label" tone="ink2" accessibilityRole="header" style={styles.listTitle}>
              {t('nutrition.catalog.amountsFor', { parts: partsText })}
            </Text>
            {keys.map((key, i) => (
              <GramsLine
                key={key}
                item={entry.dish.items[i]}
                grams={edited[key] * parts}
                text={draft[key]}
                onChangeText={(s) => setDraft((d) => ({ ...d, [key]: s }))}
              />
            ))}
          </View>
        ) : (
          <Rows title={t('nutrition.catalog.ingredients')}>
            {keys.map((key, i) => (
              <Row key={key} label={entry.dish.items[i].name} value={amount(key, entry.dish.items[i].grams * parts)} />
            ))}
          </Rows>
        )}
        {draft ? (
          <Text variant="caption" tone="ink2">
            {t('nutrition.catalog.amountsHint')}
          </Text>
        ) : userId ? (
          <Button variant="secondary" label={t('nutrition.catalog.editAmounts')} onPress={startEdit} />
        ) : null}
        {entry.tweaked && !draft ? (
          <>
            <Text variant="caption" tone="ink2">
              {t('nutrition.catalog.tweaked')}
            </Text>
            <Button
              variant="ghost"
              label={t('nutrition.catalog.original')}
              onPress={() => saveTweak(withTweak(entry, appLang(i18n.language), null), null)}
            />
          </>
        ) : null}
        <Text variant="caption" tone="ink2">
          {t('nutrition.catalog.raw')}
          {entry.more ? ` ${t('nutrition.catalog.also', { list: entry.more })}` : ''}
        </Text>
      </View>

      <View style={styles.block}>
        <Text variant="label" tone="ink2" accessibilityRole="header">
          {t('nutrition.catalog.steps')}
        </Text>
        {entry.steps.map((step, i) => (
          <View key={i} style={styles.step}>
            <View style={[styles.number, { backgroundColor: theme.surface2 }]}>
              <Text variant="label" style={{ fontFamily: Fonts.bold }}>
                {i + 1}
              </Text>
            </View>
            <Text style={styles.flex}>{step}</Text>
          </View>
        ))}
        {recipe.prep ? <Text tone="ink2">{t('nutrition.catalog.keep')}</Text> : null}
      </View>

      <Text variant="caption" tone="ink2">
        {t('nutrition.catalog.source')}
      </Text>

      <PlanSheet
        visible={adding}
        entry={entry}
        parts={parts}
        day={day}
        onClose={() => setAdding(false)}
        onAdded={() => {
          setAdding(false);
          setAdded(true);
        }}
      />
    </CoachScreen>
  );
}

type PlanSheetProps = { visible: boolean; entry: CatalogEntry; parts: number; day?: string; onClose: () => void; onAdded: () => void };

/** Quel repas et quels jours, cette semaine et la suivante. */
function PlanSheet({ visible, entry, parts, day, onClose, onAdded }: PlanSheetProps) {
  const { t, i18n } = useTranslation();
  const userId = useAuth().session?.user.id;
  const consented = !!useUserAccount(userId)?.healthConsentAt;
  const items = usePlanItems(userId);
  const now = useNow(60000);
  const today = localDay(new Date(now));
  const [meal, setMeal] = useState(defaultMeal(entry.recipe.meal));
  const [picked, setPicked] = useState<string[]>(day ? [day] : []);

  // page ouverte directement : le profil n'est peut-être pas encore chargé
  useEffect(() => {
    if (userId) void useAccount.getState().load(userId);
  }, [userId]);

  const dish = { recipeId: entry.dish.id, food: null, meal };
  const there = (d: string) => items.some((it) => it.day === d && !it.done && sameDish(it, dish));
  const weeks = [
    { key: 'thisWeek', days: weekDays(new Date(now), false).filter((d) => d >= today) },
    { key: 'nextWeek', days: weekDays(new Date(now), true) },
  ] as const;
  const chosen = weeks.flatMap((w) => w.days).filter((d) => picked.includes(d) && !there(d));
  const short = (d: string) =>
    new Intl.DateTimeFormat(i18n.language, { weekday: 'short', day: 'numeric' }).format(new Date(`${d}T12:00:00`));

  const add = () => {
    if (!userId || !chosen.length) return;
    useMealPlan.getState().add(
      userId,
      chosen.map((d) => ({ ...dish, day: d, grams: entry.dish.cookedGrams * parts })),
    );
    setPicked([]);
    onAdded();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t('nutrition.catalog.add')}>
      <View style={styles.sheet}>
        {!consented ? (
          <HealthConsentCard userId={userId} />
        ) : (
          <>
            <Choices
              label={t('nutrition.meal')}
              items={MEALS.map((m) => ({ key: m, label: t(`nutrition.meals.${m}`) }))}
              selected={(m) => m === meal}
              onSelect={setMeal}
            />
            <Text variant="bodyStrong">{t('nutrition.catalog.which')}</Text>
            {weeks.map((w) => (
              <View key={w.key} style={styles.week}>
                <Text variant="label" tone="ink2">
                  {t(`nutrition.plan.${w.key}`)}
                </Text>
                <View style={styles.chips}>
                  {w.days.map((d) => (
                    <Choice
                      key={d}
                      role="checkbox"
                      label={short(d)}
                      selected={there(d) || picked.includes(d)}
                      disabled={there(d)}
                      onPress={() => setPicked((all) => (all.includes(d) ? all.filter((x) => x !== d) : [...all, d]))}
                    />
                  ))}
                </View>
              </View>
            ))}
            <Button
              label={chosen.length ? t('nutrition.catalog.confirmDays', { count: chosen.length }) : t('nutrition.catalog.confirm')}
              disabled={!chosen.length}
              onPress={add}
            />
          </>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  macros: { flexDirection: 'row', gap: Spacing.three },
  mark: { height: 4, borderRadius: Radius.pill, marginBottom: 6 },
  block: { gap: Spacing.two },
  total: { textAlign: 'center' },
  listTitle: { marginBottom: Spacing.one },
  step: { flexDirection: 'row', gap: 12 },
  number: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sheet: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  week: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
