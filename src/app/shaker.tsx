import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { CoachScreen } from '@/components/coach/coach-screen';
import { addLine, IngredientLines, readLines, toLines } from '@/components/nutrition/ingredient-lines';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { localDay, useNutrition } from '@/lib/nutrition';
import { MAX_INGREDIENTS, rawGrams, useRecipes, type Recipe } from '@/lib/recipes';
import { freeName, nameTaken, quickItems, shakeEntry, shakeTotals, useShakes } from '@/lib/shakes';
import { useUserSupplements } from '@/lib/supplements';

/** Créer ou modifier un shaker : ce qu'on met dedans, en grammes. Un nouveau shaker est compté tout de suite dans la journée. */
export default function ShakerScreen() {
  const { t } = useTranslation();
  const { id, day } = useLocalSearchParams<{ id?: string; day?: string }>();
  const userId = useAuth().session?.user.id;
  const shakes = useShakes(userId);
  const shake = id ? shakes.find((s) => s.id === id) : undefined;

  // lien ouvert directement : le shaker n'est peut-être pas encore chargé
  useEffect(() => {
    if (userId && id && !shake) void useRecipes.getState().load(userId);
  }, [userId, id, shake]);

  if (!userId || (id && !shake))
    return <CoachScreen title={t('nutrition.shakes.title')} intro={t('nutrition.shakes.missing')} fallback="/nutrition" />;
  return <Editor key={id ?? 'new'} userId={userId} shake={shake} shakes={shakes} day={/^\d{4}-\d{2}-\d{2}$/.test(day ?? '') ? day! : localDay()} />;
}

function Editor({ userId, shake, shakes, day }: { userId: string; shake?: Recipe; shakes: Recipe[]; day: string }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const supplements = useUserSupplements(userId).list.filter((s) => s.protein || s.kcal);
  const [name, setName] = useState(() => shake?.name ?? freeName(t('nutrition.shakes.defaultName'), shakes));
  const [lines, setLines] = useState(() => toLines(shake?.items ?? []));
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // shaker enregistré mais pas encore compté (coupure entre les deux) : on ne le crée pas deux fois
  const [savedId, setSavedId] = useState<string | null>(shake?.id ?? null);

  const { items, ok } = readLines(lines);
  const totals = shakeTotals(ok ? items : []);
  // pendant l'enregistrement, le shaker est déjà dans la liste : ce n'est pas un doublon
  const taken = !busy && nameTaken(name, shakes.filter((s) => s.id !== savedId));
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/nutrition'));

  const save = async () => {
    setBusy(true);
    setError(null);
    const res = await useRecipes.getState().save(userId, { id: savedId, name, items, cookedGrams: rawGrams(items), shake: true });
    if (typeof res === 'string') {
      setBusy(false);
      return setError(t(res === 'limit' ? 'nutrition.shakes.limit' : res === 'consent' ? 'consent.required' : 'nutrition.offline'));
    }
    if (shake) {
      // la version « récente » de l'ancien shaker aurait gardé les anciennes valeurs
      useNutrition.getState().forget(shake.name);
      if (res.name !== shake.name) await useNutrition.getState().renameShake(shake.name, res.name);
      return leave();
    }
    setSavedId(res.id);
    const added = await useNutrition.getState().add(userId, [shakeEntry(res, day)]);
    setBusy(false);
    if (!added.ok) return setError(t(added.error === 'limit' ? 'nutrition.limit' : 'nutrition.shakes.notCounted'));
    leave();
  };

  const remove = async () => {
    if (!shake) return;
    setBusy(true);
    const done = await useRecipes.getState().remove(shake.id);
    setBusy(false);
    if (!done) return setError(t('nutrition.offline'));
    useNutrition.getState().forget(shake.name);
    leave();
  };

  const quick = quickItems(i18n.language.startsWith('en') ? 'en' : 'fr').filter((q) => !lines.some((l) => l.item.name === q.name));

  return (
    <CoachScreen
      title={shake ? t('nutrition.shakes.editTitle') : t('nutrition.shakes.create')}
      intro={shake ? t('nutrition.shakes.editHow') : t('nutrition.shakes.how')}
      fallback="/nutrition"
      footer={
        <>
          {error ? (
            <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <Button
            label={t(shake ? 'nutrition.shakes.save' : 'nutrition.shakes.saveAndAdd')}
            disabled={!name.trim() || taken || !lines.length || !ok}
            loading={busy}
            onPress={save}
          />
        </>
      }>
      <TextField
        label={t('nutrition.shakes.name')}
        value={name}
        onChangeText={(s) => setName(s.slice(0, 120))}
        maxLength={120}
        error={taken ? t('nutrition.shakes.taken') : null}
      />

      {lines.length ? (
        <View>
          <Text variant="display">{t('nutrition.kcal', { n: Math.round(totals.kcal) })}</Text>
          <Text tone="ink2">
            {t('nutrition.macroShort', { p: Math.round(totals.protein), c: Math.round(totals.carbs), f: Math.round(totals.fat) })}
          </Text>
        </View>
      ) : null}

      <IngredientLines userId={userId} lines={lines} onChange={setLines} saveLabel={t('nutrition.shakes.addTo')} />

      {quick.length && lines.length < MAX_INGREDIENTS ? (
        <View style={styles.quick}>
          <Text variant="label" tone="ink2">
            {t('nutrition.shakes.quick')}
          </Text>
          <View style={styles.chips}>
            {quick.map(({ key, ...item }) => (
              <Choice key={key} label={item.name} selected={false} role="button" onPress={() => setLines((all) => addLine(all, item))} />
            ))}
          </View>
        </View>
      ) : null}

      {lines.length ? (
        <Text variant="caption" tone="ink2">
          {t('nutrition.shakes.liquids')}
        </Text>
      ) : null}
      {supplements.length ? (
        <Text variant="caption" tone="ink2">
          {t('nutrition.shakes.twice', {
            names: supplements.map((s) => (s.kind === 'custom' ? (s.name ?? t('supplements.custom')) : t(`supplements.kinds.${s.kind}`))).join(', '),
          })}
        </Text>
      ) : null}

      {shake ? (
        confirm ? (
          <Button variant="danger" label={t('nutrition.shakes.deleteConfirm')} loading={busy} onPress={remove} />
        ) : (
          <Button variant="ghost" label={t('nutrition.shakes.delete')} onPress={() => setConfirm(true)} />
        )
      ) : null}
    </CoachScreen>
  );
}

const styles = StyleSheet.create({
  quick: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
