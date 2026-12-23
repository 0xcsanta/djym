import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { AddFoodSheet } from '@/components/nutrition/add-food-sheet';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/page';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Fonts, Radius, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { portion, useNutrition } from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';
import { MAX_INGREDIENTS, rawGrams, recipePer100, useRecipes, useUserRecipes, type Ingredient, type RecipeError } from '@/lib/recipes';

/** Ingrédient en cours de saisie : les grammes restent du texte, et `key` suit la ligne si on en retire une autre. */
type Line = { key: number; item: Ingredient; grams: string };
type Draft = { name: string; lines: Line[]; cooked: string };

const fmt = (n: number) => String(Math.round(n * 10) / 10);
const clean = (s: string) => s.replace(/[^0-9.,]/g, '').slice(0, 7);
const EMPTY: Draft = { name: '', lines: [], cooked: '' };

/** Nouvelle recette pas encore enregistrée : reprise si on a quitté l'écran par erreur (en mémoire seulement). */
const unsaved = new Map<string, Draft>();

/** Créer ou modifier une recette : ingrédients, puis poids du plat cuit. */
export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const userId = useAuth().session?.user.id;
  const recipes = useUserRecipes(userId);
  const recipe = id ? recipes.find((r) => r.id === id) : undefined;

  // lien ouvert directement : la recette n'est peut-être pas encore chargée
  useEffect(() => {
    if (userId && id && !recipe) void useRecipes.getState().load(userId);
  }, [userId, id, recipe]);

  if (!userId || (id && !recipe)) return <RecipeMissing />;
  const draft: Draft = recipe
    ? {
        name: recipe.name,
        cooked: fmt(recipe.cookedGrams),
        lines: recipe.items.map((item, key) => ({ key, item, grams: fmt(item.grams) })),
      }
    : (unsaved.get(userId) ?? EMPTY);
  return <Editor key={id ?? 'new'} id={id ?? null} userId={userId} initial={draft} />;
}

function RecipeMissing() {
  const { t } = useTranslation();
  return <CoachScreen title={t('nutrition.recipes.title')} intro={t('nutrition.recipes.missing')} fallback="/nutrition" />;
}

function Editor({ id, userId, initial }: { id: string | null; userId: string; initial: Draft }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [lines, setLines] = useState(initial.lines);
  const [cooked, setCooked] = useState(initial.cooked);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<RecipeError | null>(null);

  useEffect(() => {
    if (!id) unsaved.set(userId, { name, lines, cooked });
  }, [id, userId, name, lines, cooked]);

  const items = lines.map((l) => ({ ...l.item, grams: parseNum(l.grams) }));
  const gramsOk = items.every((it) => it.grams > 0 && it.grams <= 5000);
  const raw = gramsOk ? rawGrams(items) : 0;
  const cookedGrams = parseNum(cooked);
  const cookedOk = cookedGrams > 0 && cookedGrams <= 50000;
  const per100 = gramsOk && cookedOk ? recipePer100(items, cookedGrams) : null;

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/nutrition'));

  const save = async () => {
    setBusy(true);
    setError(null);
    const res = await useRecipes.getState().save(userId, { id, name, items, cookedGrams });
    setBusy(false);
    if (typeof res === 'string') return setError(res);
    unsaved.delete(userId);
    // la version « récente » de l'ancien plat aurait gardé les anciennes valeurs
    if (id) useNutrition.getState().forget(initial.name);
    leave();
  };

  const remove = async () => {
    if (!id) return;
    setBusy(true);
    const ok = await useRecipes.getState().remove(id);
    setBusy(false);
    if (!ok) return setError('offline');
    useNutrition.getState().forget(initial.name);
    leave();
  };

  return (
    <CoachScreen
      title={t(id ? 'nutrition.recipes.editTitle' : 'nutrition.recipes.create')}
      intro={lines.length ? undefined : t('nutrition.recipes.how')}
      fallback="/nutrition"
      footer={
        <>
          {error ? (
            <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
              {t(error === 'limit' ? 'nutrition.recipes.limit' : error === 'consent' ? 'consent.required' : 'nutrition.offline')}
            </Text>
          ) : null}
          <Button label={t('nutrition.recipes.save')} disabled={!name.trim() || !per100} loading={busy} onPress={save} />
        </>
      }>
      <TextField
        label={t('nutrition.recipes.name')}
        placeholder={t('nutrition.recipes.namePlaceholder')}
        value={name}
        onChangeText={(s) => setName(s.slice(0, 120))}
        maxLength={120}
      />

      <View>
        {lines.map((l, i) => (
          <SwipeToDelete key={l.key} kind="ingredient" name={l.item.name} onDelete={() => setLines((all) => all.filter((x) => x.key !== l.key))}>
            <View style={[styles.line, { borderTopColor: theme.line }]}>
              <View style={styles.flex}>
                <Text variant="bodyStrong">{l.item.name}</Text>
                <Text variant="caption" tone="ink2">
                  {t('nutrition.kcal', { n: Math.round(items[i].grams > 0 ? portion(l.item, items[i].grams).kcal : 0) })}
                </Text>
              </View>
              <TextInput
                value={l.grams}
                onChangeText={(s) => setLines((all) => all.map((x) => (x.key === l.key ? { ...x, grams: clean(s) } : x)))}
                keyboardType="decimal-pad"
                inputMode="decimal"
                selectTextOnFocus
                accessibilityLabel={`${l.item.name}, ${t('nutrition.quantity')}`}
                style={[styles.input, { backgroundColor: theme.input, color: theme.ink }]}
              />
              <Text tone="ink2">g</Text>
              <IconButton
                icon="close"
                size={20}
                tone="ink2"
                label={t('nutrition.recipes.removeIngredient', { name: l.item.name })}
                onPress={() => setLines((all) => all.filter((x) => x.key !== l.key))}
              />
            </View>
          </SwipeToDelete>
        ))}
        {lines.length < MAX_INGREDIENTS ? (
          <Button
            variant={lines.length ? 'ghost' : 'secondary'}
            label={t('nutrition.recipes.addIngredient')}
            onPress={() => setAdding(true)}
          />
        ) : null}
      </View>

      {lines.length ? (
        <>
          <TextField
            label={t('nutrition.recipes.cooked')}
            hint={t('nutrition.recipes.cookedHint')}
            value={cooked}
            onChangeText={(s) => setCooked(clean(s))}
            keyboardType="decimal-pad"
            inputMode="decimal"
          />
          {raw > 0 && !cooked ? (
            <Button variant="ghost" label={t('nutrition.recipes.sameWeight', { n: fmt(raw) })} onPress={() => setCooked(fmt(raw))} />
          ) : null}
          {per100 ? (
            <Text variant="bodyStrong">
              {t('nutrition.per100', { kcal: fmt(per100.kcal), p: fmt(per100.protein), c: fmt(per100.carbs), f: fmt(per100.fat) })}
            </Text>
          ) : gramsOk && cookedOk ? (
            <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
              {t('nutrition.recipes.badWeight')}
            </Text>
          ) : null}
        </>
      ) : null}

      {id ? (
        confirm ? (
          <Button variant="danger" label={t('nutrition.recipes.deleteConfirm')} loading={busy} onPress={remove} />
        ) : (
          <Button variant="ghost" label={t('nutrition.recipes.delete')} onPress={() => setConfirm(true)} />
        )
      ) : null}

      {adding ? (
        <AddFoodSheet
          userId={userId}
          onClose={() => setAdding(false)}
          onIngredient={(item) =>
            setLines((all) =>
              all.length < MAX_INGREDIENTS
                ? [...all, { key: Math.max(-1, ...all.map((x) => x.key)) + 1, item, grams: fmt(item.grams) }]
                : all,
            )
          }
        />
      ) : null}
    </CoachScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 60, paddingVertical: 8, borderTopWidth: 1, marginRight: -10 },
  input: {
    width: 76,
    minWidth: 0,
    height: TouchTarget,
    borderRadius: Radius.md,
    textAlign: 'center',
    fontFamily: Fonts.displayBold,
    fontSize: 17,
  },
});
