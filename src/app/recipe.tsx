import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { cleanGrams, fmtGrams, IngredientLines, readLines, toLines, type Line } from '@/components/nutrition/ingredient-lines';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/lib/auth-context';
import { useNutrition } from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';
import { rawGrams, recipePer100, useRecipes, useUserRecipes, type RecipeError } from '@/lib/recipes';

type Draft = { name: string; lines: Line[]; cooked: string };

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
        cooked: fmtGrams(recipe.cookedGrams),
        lines: toLines(recipe.items),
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
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [lines, setLines] = useState(initial.lines);
  const [typedCooked, setCooked] = useState(initial.cooked);
  // plat sans cuisson : son poids est la somme des ingrédients, il suit donc quand on change des grammes
  const [uncooked, setUncooked] = useState(() => !!initial.cooked && initial.cooked === fmtGrams(rawGrams(readLines(initial.lines).items)));
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<RecipeError | null>(null);

  const { items, ok: gramsOk } = readLines(lines);
  const raw = gramsOk ? rawGrams(items) : 0;
  const cooked = !uncooked ? typedCooked : raw > 0 ? fmtGrams(raw) : '';

  useEffect(() => {
    if (!id) unsaved.set(userId, { name, lines, cooked });
  }, [id, userId, name, lines, cooked]);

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

      <IngredientLines userId={userId} lines={lines} onChange={setLines} saveLabel={t('nutrition.recipes.addToRecipe')} />

      {lines.length ? (
        <>
          <TextField
            label={t('nutrition.recipes.cooked')}
            hint={t('nutrition.recipes.cookedHint')}
            value={cooked}
            onChangeText={(s) => {
              setUncooked(false);
              setCooked(cleanGrams(s));
            }}
            keyboardType="decimal-pad"
            inputMode="decimal"
          />
          {raw > 0 && !cooked ? (
            <Button variant="ghost" label={t('nutrition.recipes.sameWeight', { n: fmtGrams(raw) })} onPress={() => setUncooked(true)} />
          ) : null}
          {per100 ? (
            <Text variant="bodyStrong">
              {t('nutrition.per100', { kcal: fmtGrams(per100.kcal), p: fmtGrams(per100.protein), c: fmtGrams(per100.carbs), f: fmtGrams(per100.fat) })}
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
    </CoachScreen>
  );
}
