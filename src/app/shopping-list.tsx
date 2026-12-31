import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { WeekChoice } from '@/components/nutrition/week-choice';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/page';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Fonts, Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { halves, piecesToBuy, usePlanRecipes } from '@/lib/meal-catalog';
import { shopping, useExtras, useMealPlan, usePlanItems, useWeekChoices, weekDays } from '@/lib/meal-plan';
import { localDay } from '@/lib/nutrition';
import { shareText } from '@/lib/share-text';

/** Liste de courses de la semaine, calculée depuis les repas prévus. Marche sans réseau. */
export default function ShoppingListScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { week: param } = useLocalSearchParams<{ week?: string }>();
  const userId = useAuth().session?.user.id;
  const recipes = usePlanRecipes(userId);
  const items = usePlanItems(userId);
  const extras = useExtras(userId);
  const now = useNow(60000);
  const today = localDay(new Date(now));
  const [next, setNext] = useState(param === 'next');
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<'copied' | 'error' | null>(null);

  const days = weekDays(new Date(now), next);
  const week = days[0];
  const choices = useWeekChoices(userId, week);
  const planned = items.filter((it) => !it.done && it.day >= today && days.includes(it.day));
  const { dishes, lines } = shopping(planned, recipes, choices.dishes);

  const number = (n: number, max: number) => new Intl.NumberFormat(i18n.language, { maximumFractionDigits: max }).format(n);
  const weight = (g: number) => (g >= 1000 ? `${number(g / 1000, 2)} kg` : `${number(Math.max(1, Math.round(g)), 0)} g`);
  const amount = (l: { key: string; grams: number }) => {
    const pieces = piecesToBuy(l.key, l.grams);
    return pieces ? `${pieces} (${weight(l.grams)})` : weight(l.grams);
  };
  // coché tant que la quantité achetée suffit : si on prévoit un plat de plus, la ligne se décoche
  const bought = (key: string, grams: number) => (choices.bought[key] ?? 0) >= grams - 0.5;
  const left = lines.filter((l) => !bought(l.key, l.grams));
  const all = [...left, ...lines.filter((l) => bought(l.key, l.grams))];
  const leftExtras = extras.filter((e) => !e.checked);

  if (!userId) return null;
  const store = useMealPlan.getState();

  const addExtra = () => {
    if (!text.trim()) return;
    store.addExtra(userId, text);
    setText('');
  };

  const share = async () => {
    const res = await shareText(
      [...left.map((l) => `- ${l.name} : ${amount(l)}`), ...leftExtras.map((e) => `- ${e.text}`)].join('\n'),
    );
    setNotice(res === 'copied' || res === 'error' ? res : null);
  };

  return (
    <CoachScreen
      title={t('nutrition.shopping.title')}
      fallback="/meal-plan"
      right={
        left.length || leftExtras.length ? (
          <IconButton icon="share-outline" size={24} label={t('nutrition.shopping.share')} onPress={share} />
        ) : undefined
      }>
      <WeekChoice next={next} onChange={setNext} />

      {dishes.length ? (
        <View>
          <Text variant="heading" accessibilityRole="header" style={styles.title}>
            {t('nutrition.shopping.dishes')}
          </Text>
          {dishes.map(({ recipe, planned: share, count }) => (
            <View key={recipe.id} style={[styles.dish, { borderTopColor: theme.line }]}>
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={2}>
                  {recipe.name}
                </Text>
                <Text variant="caption" tone="ink2">
                  {recipe.serving
                    ? t('nutrition.catalog.plannedParts', { count: share, n: halves(share) })
                    : t('nutrition.shopping.planned', { n: number(share, 2) })}
                </Text>
              </View>
              <IconButton
                icon="remove"
                size={22}
                label={t('nutrition.shopping.less', { name: recipe.name })}
                disabled={count <= 0}
                onPress={() => store.setDishes(userId, week, recipe.id, Math.max(0, count - 0.5))}
              />
              <Text variant="bodyStrong" style={styles.count}>
                {number(count, 1)}
              </Text>
              <IconButton
                icon="add"
                size={22}
                label={t('nutrition.shopping.more', { name: recipe.name })}
                disabled={count >= 20}
                onPress={() => store.setDishes(userId, week, recipe.id, count + 0.5)}
              />
            </View>
          ))}
          <Text variant="caption" tone="ink2">
            {dishes.some((d) => !d.recipe.serving) ? `${t('nutrition.shopping.wholeDishes')} ` : ''}
            {t('nutrition.shopping.dishesHint')}
          </Text>
        </View>
      ) : null}

      <View style={styles.card}>
        {!lines.length && !extras.length ? <Text tone="ink2">{t('nutrition.shopping.empty')}</Text> : null}
        {lines.length + extras.length > 0 && !left.length && !leftExtras.length ? (
          <Text tone="okText">{t('nutrition.shopping.allDone')}</Text>
        ) : null}
        <View>
          {all.map((l) => (
            <Line
              key={l.key}
              name={l.name}
              amount={amount(l)}
              checked={bought(l.key, l.grams)}
              onPress={() => store.setBought(userId, week, l.key, bought(l.key, l.grams) ? null : l.grams)}
            />
          ))}
          {extras.map((e) => (
            <Line key={e.id} name={e.text} checked={e.checked} onPress={() => store.toggleExtra(e.id)} />
          ))}
        </View>
        {extras.some((e) => e.checked) ? (
          <Button variant="ghost" label={t('nutrition.shopping.clear')} onPress={store.clearExtras} />
        ) : null}
        <TextField
          label={t('nutrition.shopping.extra')}
          placeholder={t('nutrition.shopping.extraPlaceholder')}
          value={text}
          onChangeText={(s) => setText(s.slice(0, 80))}
          onSubmitEditing={addExtra}
          returnKeyType="done"
          submitBehavior="submit"
        />
        {text.trim() ? <Button variant="secondary" label={t('nutrition.shopping.addExtra')} onPress={addExtra} /> : null}
      </View>

      {notice ? (
        <Text variant="label" tone={notice === 'error' ? 'danger' : 'okText'} accessibilityLiveRegion="polite">
          {t(notice === 'error' ? 'nutrition.shopping.shareError' : 'nutrition.shopping.copied')}
        </Text>
      ) : null}
      {!lines.length ? (
        <Button label={t('nutrition.shopping.plan')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/meal-plan'))} />
      ) : null}
    </CoachScreen>
  );
}

function Line({ name, amount, checked, onPress }: { name: string; amount?: string; checked: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      aria-checked={checked}
      accessibilityLabel={amount ? `${name}, ${amount}` : name}
      style={[styles.line, { borderTopColor: theme.line }]}>
      <Ionicons name={checked ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={checked ? theme.okText : theme.ink2} />
      <Text tone={checked ? 'ink2' : 'ink'} style={[styles.flex, checked && styles.done]} numberOfLines={2}>
        {name}
      </Text>
      {amount ? (
        <Text variant="label" tone={checked ? 'ink2' : 'ink'} style={{ fontFamily: Fonts.bold }}>
          {amount}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.two },
  title: { paddingBottom: Spacing.two },
  dish: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderTopWidth: 1, marginRight: -10 },
  count: { minWidth: 32, textAlign: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingVertical: 8, borderTopWidth: 1 },
  done: { textDecorationLine: 'line-through' },
});
