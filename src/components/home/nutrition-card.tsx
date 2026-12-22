import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ageFrom, useUserAccount } from '@/lib/account';
import { fetchLatestWeight } from '@/lib/body';
import { kcalStatus, localDay, sum, targets, useDayEntries, useNutrition } from '@/lib/nutrition';

/** Accueil : calories et protéines du jour (seulement avec l'accord pour les données de santé). */
export function NutritionCard({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const goal = useNutrition((s) => s.goal);
  const [day] = useState(() => localDay());
  const entries = useDayEntries(userId, day);
  const [weight, setWeight] = useState<number | null>(null);

  useEffect(() => {
    if (!consented) return;
    void useNutrition.getState().load(userId, day);
    void fetchLatestWeight().then(setWeight);
  }, [consented, userId, day]);

  if (!consented) return null;
  const total = sum(entries);
  const target = targets({
    sex: account?.sex ?? null,
    age: ageFrom(account?.birthYear ?? null),
    heightCm: account?.heightCm ?? null,
    weightKg: weight,
    daysPerWeek: account?.daysPerWeek ?? null,
    goal,
  });
  const pct = target ? Math.min(1, total.kcal / target.kcal) : 0;

  return (
    <GlassCard style={styles.card}>
      <Pressable onPress={() => router.navigate('/nutrition')} accessibilityRole="button" style={styles.head}>
        <Ionicons name="nutrition-outline" size={20} color={theme.accentText} />
        <Text variant="heading" style={styles.flex}>
          {t('nutrition.home')}
        </Text>
        <Text variant="label" tone="accentText" style={{ fontFamily: Fonts.bold }}>
          {Math.round(total.kcal)}
          {target ? ` / ${target.kcal}` : ''} kcal
        </Text>
        <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
      </Pressable>
      {target ? (
        <View style={[styles.bar, { backgroundColor: theme.surface2 }]}>
          <View
            style={[
              styles.fill,
              { width: `${pct * 100}%`, backgroundColor: kcalStatus(total.kcal, target) === 'over' ? theme.danger : theme.primary },
            ]}
          />
        </View>
      ) : null}
      <Text variant="caption" tone="ink2">
        {t('nutrition.macroShort', { p: Math.round(total.protein), c: Math.round(total.carbs), f: Math.round(total.fat) })}
      </Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 },
  bar: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
});
