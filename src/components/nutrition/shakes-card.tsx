import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FoodArt } from '@/components/nutrition/food-art';
import { IconButton } from '@/components/ui/page';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { sum, useNutrition, type MealEntry } from '@/lib/nutrition';
import { useRecipes, type Recipe } from '@/lib/recipes';
import { MAX_PER_DAY, shakeEntry, shakeTotals } from '@/lib/shakes';

type Props = {
  userId: string;
  day: string;
  shakes: Recipe[];
  /** lignes du journal de ce jour, par shaker */
  drunk: Map<string, MealEntry[]>;
  onError: (text: string) => void;
};

/** Shakers du jour : + à chaque shaker bu, − pour en retirer un. Toucher le nom pour changer ce qu'il y a dedans. */
export function ShakesCard({ userId, day, shakes, drunk, onError }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void useRecipes.getState().load(userId);
  }, [userId]);

  const add = async (s: Recipe) => {
    setBusy(true);
    const res = await useNutrition.getState().add(userId, [shakeEntry(s, day)]);
    setBusy(false);
    if (!res.ok) onError(t(res.error === 'limit' ? 'nutrition.limit' : res.error === 'consent' ? 'consent.required' : 'nutrition.offline'));
  };
  const takeBack = async (e: MealEntry) => {
    setBusy(true);
    const ok = await useNutrition.getState().remove(e);
    setBusy(false);
    if (!ok) onError(t('nutrition.edit.failed'));
  };

  const total = sum([...drunk.values()].flat()).kcal;
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <Pressable
        onPress={() => router.push({ pathname: '/shaker', params: { day } })}
        accessibilityRole="button"
        accessibilityLabel={t('nutrition.shakes.create')}
        style={({ pressed }) => [styles.head, pressed && { opacity: 0.6 }]}>
        <FoodArt name="shaker" size={52} />
        <View style={styles.flex}>
          <Text variant="heading">{t('nutrition.shakes.title')}</Text>
          {total > 0 ? (
            <Text variant="label" tone="ink2">
              {t('nutrition.kcal', { n: Math.round(total) })}
            </Text>
          ) : null}
        </View>
        <View style={[styles.plus, { backgroundColor: theme.primary }]}>
          <Ionicons name="add" size={24} color={theme.onPrimary} />
        </View>
      </Pressable>
      {shakes.map((s) => {
        const mine = drunk.get(s.id) ?? [];
        const v = shakeTotals(s.items);
        return (
          <SwipeToDelete
            key={s.id}
            kind="shake"
            name={s.name}
            onDelete={async () => {
              const ok = await useRecipes.getState().remove(s.id);
              if (ok) useNutrition.getState().forget(s.name);
              return ok;
            }}>
            <View style={[styles.line, { borderTopColor: theme.line }]}>
              <View style={styles.row}>
                <Pressable
                  onPress={() => router.push({ pathname: '/shaker', params: { id: s.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={t('nutrition.recipes.edit', { name: s.name })}
                  style={({ pressed }) => [styles.flex, pressed && { opacity: 0.6 }]}>
                  <Text numberOfLines={2}>{s.name}</Text>
                  <Text variant="caption" tone="ink2">
                    {t('nutrition.shakes.row', { kcal: Math.round(v.kcal), p: Math.round(v.protein) })}
                  </Text>
                </Pressable>
                <IconButton
                  icon="remove"
                  size={24}
                  label={t('nutrition.shakes.less', { name: s.name })}
                  disabled={busy || !mine.length}
                  onPress={() => takeBack(mine[mine.length - 1])}
                />
                <View accessibilityLiveRegion="polite">
                  <Text variant="heading" tone={mine.length ? 'ink' : 'ink2'} style={styles.count}>
                    {mine.length}
                  </Text>
                </View>
                <IconButton
                  icon="add"
                  size={24}
                  label={t('nutrition.shakes.more', { name: s.name })}
                  disabled={busy || mine.length >= MAX_PER_DAY}
                  onPress={() => add(s)}
                />
              </View>
            </View>
          </SwipeToDelete>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: Radius.lg, paddingHorizontal: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76 },
  plus: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  line: { borderTopWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 6, marginRight: -8 },
  count: { minWidth: 24, textAlign: 'center' },
});
