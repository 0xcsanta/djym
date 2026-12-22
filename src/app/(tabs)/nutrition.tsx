import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { HealthConsentCard } from '@/components/health/health-consent-card';
import { AddFoodSheet } from '@/components/nutrition/add-food-sheet';
import { FastingCard } from '@/components/nutrition/fasting-card';
import { PlannedMeals } from '@/components/nutrition/planned-meals';
import { Button } from '@/components/ui/button';
import { GlassCard, ScreenGlow } from '@/components/ui/glass';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { useTabBarSpace } from '@/components/ui/tab-bar-space';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ageFrom, useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { fetchLatestWeight } from '@/lib/body';
import { dayName } from '@/lib/meal-plan';
import {
  fetchAiRemaining,
  KCAL_MARGIN,
  kcalStatus,
  localDay,
  mealForNow,
  MEALS,
  NUTRITION_GOALS,
  sum,
  targets,
  useDayEntries,
  useNutrition,
  type Meal,
  type MealEntry,
  type Targets,
} from '@/lib/nutrition';
import { parseNum } from '@/lib/parse-num';

const DAY_MS = 24 * 3600 * 1000;
/** On peut remonter 7 jours en arrière (comme la base l'accepte pour les compléments). */
const MAX_BACK = 7;

const dayFromOffset = (offset: number) => localDay(new Date(Date.now() - offset * DAY_MS));

/** Journal alimentaire du jour : objectif, macros, repas, ajout par recherche, code-barres ou photo (IA). */
export default function NutritionScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const goal = useNutrition((s) => s.goal);
  const [offset, setOffset] = useState(0);
  const [day, setDay] = useState(() => localDay());
  const entries = useDayEntries(userId, day);
  const [weight, setWeight] = useState<number | null>(null);
  const [aiRemaining, setAiRemaining] = useState<number | null>(null);
  const [adding, setAdding] = useState<Meal | null>(null);
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    await useAccount.getState().load(userId);
    if (!useAccount.getState().healthConsentAt) return;
    await Promise.all([
      useNutrition.getState().load(userId, day),
      fetchLatestWeight().then(setWeight),
      fetchAiRemaining().then(setAiRemaining),
    ]);
  }, [userId, day]);

  useFocusEffect(
    useCallback(() => {
      // le jour change à minuit : on recalcule la date en revenant sur l'onglet
      setDay(dayFromOffset(offset));
      void load();
    }, [load, offset]),
  );

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(id);
  }, [notice]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const goTo = (next: number) => {
    const o = Math.min(MAX_BACK, Math.max(0, next));
    setOffset(o);
    setDay(dayFromOffset(o));
  };

  const age = ageFrom(account?.birthYear ?? null);
  const target = targets({
    sex: account?.sex ?? null,
    age,
    heightCm: account?.heightCm ?? null,
    weightKg: weight,
    daysPerWeek: account?.daysPerWeek ?? null,
    goal,
  });
  const status = target ? kcalStatus(sum(entries).kcal, target) : null;
  const totals = useMemo(() => sum(entries), [entries]);
  const byMeal = useMemo(() => {
    const m: Record<Meal, MealEntry[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
    for (const e of entries) m[e.meal].push(e);
    return m;
  }, [entries]);

  const lang = i18n.language.startsWith('en') ? 'en' : 'fr';
  const dayLabel =
    offset === 0
      ? t('nutrition.today')
      : offset === 1
        ? t('nutrition.yesterday')
        : dayName(day, lang);

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.three, paddingBottom: tabSpace }]}
        refreshControl={consented ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.ink2} /> : undefined}>
        <Text variant="display" accessibilityRole="header">
          {t('nutrition.title')}
        </Text>

        {!account ? (
          <ActivityIndicator color={theme.ink2} />
        ) : !consented ? (
          <HealthConsentCard userId={userId} />
        ) : (
          <>
            {/* Jour affiché */}
            <View style={styles.dayRow}>
              <Pressable
                onPress={() => goTo(offset + 1)}
                disabled={offset >= MAX_BACK}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('nutrition.prevDay')}
                style={[styles.dayBtn, { opacity: offset >= MAX_BACK ? 0.3 : 1 }]}>
                <Ionicons name="chevron-back" size={22} color={theme.accentText} />
              </Pressable>
              <Text variant="bodyStrong" style={styles.dayLabel}>
                {dayLabel}
              </Text>
              <Pressable
                onPress={() => goTo(offset - 1)}
                disabled={offset === 0}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('nutrition.nextDay')}
                style={[styles.dayBtn, { opacity: offset === 0 ? 0.3 : 1 }]}>
                <Ionicons name="chevron-forward" size={22} color={theme.accentText} />
              </Pressable>
            </View>

            {/* Bilan du jour */}
            <GlassCard style={styles.summary}>
              <View style={styles.kcalRow}>
                <View style={styles.flex}>
                  <Text variant="caption" tone="ink2">
                    {t('nutrition.eaten')}
                  </Text>
                  <Text variant="display">{Math.round(totals.kcal)}</Text>
                  <Text variant="caption" tone="ink2">
                    {target ? t('nutrition.ofTarget', { low: target.low, high: target.high }) : t('nutrition.noTarget')}
                  </Text>
                </View>
                {target && status === 'in' ? (
                  <View style={styles.inBox}>
                    <Ionicons name="checkmark-circle" size={20} color={theme.okText} />
                    <Text variant="label" tone="okText">
                      {t('nutrition.inTarget')}
                    </Text>
                  </View>
                ) : target ? (
                  <View style={styles.leftBox}>
                    <Text variant="number" tone={status === 'over' ? 'danger' : 'okText'}>
                      {Math.round(status === 'over' ? totals.kcal - target.high : target.kcal - totals.kcal)}
                    </Text>
                    <Text variant="caption" tone="ink2">
                      {t(status === 'over' ? 'nutrition.over' : 'nutrition.left')}
                    </Text>
                  </View>
                ) : null}
              </View>
              {target ? <RangeBar kcal={totals.kcal} target={target} /> : null}
              <View style={styles.macros}>
                {(['protein', 'carbs', 'fat'] as const).map((k) => (
                  <View key={k} style={styles.macro}>
                    <Text variant="caption" tone="ink2">
                      {t(`nutrition.macros.${k}`)}
                    </Text>
                    <Text variant="label" style={{ fontFamily: Fonts.bold }}>
                      {Math.round(totals[k])}
                      {target ? ` / ${target[k]}` : ''} g
                    </Text>
                    {target ? <Bar value={totals[k]} max={target[k]} color={MACRO_COLORS[k]} /> : null}
                  </View>
                ))}
              </View>
              <Pressable onPress={() => setGoalOpen(true)} accessibilityRole="button" style={[styles.goalRow, { borderTopColor: theme.line }]}>
                <Ionicons name="flag-outline" size={18} color={theme.accentText} />
                <Text variant="label" style={styles.flex}>
                  {t('nutrition.goals.title')} · {t(`nutrition.goals.${goal}`)}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={theme.ink2} />
              </Pressable>
              {!target ? (
                <View style={styles.missing}>
                  <Text variant="caption" tone="ink2">
                    {t('nutrition.goals.missing')}
                  </Text>
                  <View style={styles.missingBtns}>
                    {!account.heightCm || !account.birthYear ? (
                      <Button variant="secondary" label={t('nutrition.goals.complete')} onPress={() => router.push('/onboarding?edit=1')} />
                    ) : null}
                    {!weight ? (
                      <Button variant="secondary" label={t('nutrition.goals.addWeight')} onPress={() => router.push('/body')} />
                    ) : null}
                  </View>
                </View>
              ) : null}
            </GlassCard>

            <View style={styles.links}>
              <LinkCard icon="calendar-outline" label={t('nutrition.plan.title')} onPress={() => router.push('/meal-plan')} />
              <LinkCard icon="cart-outline" label={t('nutrition.shopping.title')} onPress={() => router.push('/shopping-list')} />
            </View>

            {/* Repas */}
            {MEALS.map((m) => {
              const list = byMeal[m];
              const kcal = Math.round(sum(list).kcal);
              return (
                <GlassCard key={m} style={styles.mealCard}>
                  <View style={styles.mealHead}>
                    <Text variant="heading" style={styles.flex}>
                      {t(`nutrition.meals.${m}`)}
                    </Text>
                    {list.length ? (
                      <Text variant="label" tone="ink2">
                        {t('nutrition.kcal', { n: kcal })}
                      </Text>
                    ) : null}
                    <Pressable
                      onPress={() => setAdding(m)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t('nutrition.addTo', { meal: t(`nutrition.meals.${m}`) })}
                      style={[styles.addBtn, { backgroundColor: theme.primary }]}>
                      <Ionicons name="add" size={22} color={theme.onPrimary} />
                    </Pressable>
                  </View>
                  {list.length === 0 ? (
                    <Text variant="caption" tone="ink2">
                      {t('nutrition.emptyMeal')}
                    </Text>
                  ) : (
                    list.map((e) => (
                      <Pressable
                        key={e.id}
                        onPress={() => setEditing(e)}
                        accessibilityRole="button"
                        style={({ pressed }) => [styles.entry, { borderTopColor: theme.line }, pressed && { opacity: 0.7 }]}>
                        <View style={styles.flex}>
                          <Text numberOfLines={2}>
                            {e.name}
                            {e.source === 'ai' ? (
                              <Text variant="caption" tone="accentText">
                                {'  '}
                                {t('nutrition.aiBadge')}
                              </Text>
                            ) : null}
                          </Text>
                          <Text variant="caption" tone="ink2">
                            {[e.grams ? t('nutrition.grams', { n: Math.round(e.grams) }) : null, t('nutrition.macroShort', { p: Math.round(e.protein), c: Math.round(e.carbs), f: Math.round(e.fat) })]
                              .filter(Boolean)
                              .join(' · ')}
                          </Text>
                        </View>
                        <Text variant="label" style={{ fontFamily: Fonts.bold }}>
                          {Math.round(e.kcal)}
                        </Text>
                      </Pressable>
                    ))
                  )}
                  {userId ? (
                    <PlannedMeals userId={userId} day={day} meal={m} onNotice={(text, error) => setNotice({ text, error })} />
                  ) : null}
                </GlassCard>
              );
            })}

            {offset === 0 && userId ? <FastingCard userId={userId} birthYear={account.birthYear} heightCm={account.heightCm} weightKg={weight} /> : null}

            <Button
              label={t('nutrition.add')}
              icon={<Ionicons name="add" size={22} color={theme.onPrimary} />}
              onPress={() => setAdding(offset === 0 ? mealForNow() : 'lunch')}
            />

            <Text variant="caption" tone="ink2">
              {t('nutrition.disclaimer')}
            </Text>
          </>
        )}

        {notice ? (
          <Text variant="label" tone={notice.error ? 'danger' : 'okText'} accessibilityLiveRegion="polite">
            {notice.text}
          </Text>
        ) : null}
      </ScrollView>

      {adding && userId ? (
        <AddFoodSheet
          userId={userId}
          day={day}
          meal={adding}
          aiRemaining={aiRemaining}
          onClose={() => setAdding(null)}
          onNotice={(text, error) => setNotice({ text, error })}
          onAiUsed={setAiRemaining}
        />
      ) : null}

      {editing ? (
        <EntrySheet
          entry={editing}
          onClose={() => setEditing(null)}
          onError={() => setNotice({ text: t('nutrition.edit.failed'), error: true })}
        />
      ) : null}

      <Sheet visible={goalOpen} onClose={() => setGoalOpen(false)} title={t('nutrition.goals.title')}>
        {NUTRITION_GOALS.map((g) => (
          <SheetAction
            key={g}
            label={t(`nutrition.goals.${g}`)}
            selected={g === goal}
            onPress={() => {
              useNutrition.getState().setGoal(g);
              setGoalOpen(false);
            }}
          />
        ))}
        <View style={styles.sheetNote}>
          <Text variant="caption" tone="ink2">
            {t(`nutrition.goals.${goal}Hint`)}
          </Text>
          {age !== null && age < 18 ? (
            <Text variant="caption" tone="ink2">
              {t('nutrition.goals.minor')}
            </Text>
          ) : null}
          <Text variant="caption" tone="ink2">
            {t('nutrition.goals.how', { p: goal === 'lose' ? 2 : 1.6 })}
          </Text>
          <Text variant="caption" tone="ink2">
            {t('nutrition.goals.margin', { n: KCAL_MARGIN })}
          </Text>
        </View>
      </Sheet>
    </View>
  );
}

function LinkCard({ icon, label, onPress }: { icon: 'calendar-outline' | 'cart-outline'; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.link, { backgroundColor: pressed ? theme.line : theme.surface2 }]}>
      <Ionicons name={icon} size={20} color={theme.accentText} />
      <Text variant="label" style={styles.flex}>
        {label}
      </Text>
    </Pressable>
  );
}

const MACRO_COLORS = { protein: '#FF8A3D', carbs: '#3DC8FF', fat: '#C77DFF' } as const;

/** Macros : la barre se remplit, sans virer au rouge. Un peu plus de protéines un jour n'est pas une faute. */
function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const theme = useTheme();
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View style={[styles.barThin, { backgroundColor: theme.surface2 }]}>
      <View style={[styles.barFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

/** Calories : la zone verte est la fourchette à viser. */
function RangeBar({ kcal, target }: { kcal: number; target: Targets }) {
  const theme = useTheme();
  const max = target.high * 1.1;
  const at = (v: number) => `${Math.min(1, v / max) * 100}%` as const;
  return (
    <View style={[styles.bar, { backgroundColor: theme.surface2 }]}>
      <View style={[styles.zone, { left: at(target.low), width: at(target.high - target.low), backgroundColor: theme.ok }]} />
      <View style={[styles.barFill, { width: at(kcal), backgroundColor: kcalStatus(kcal, target) === 'over' ? theme.danger : theme.primary }]} />
    </View>
  );
}

function EntrySheet({ entry, onClose, onError }: { entry: MealEntry; onClose: () => void; onError: () => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState(entry.grams ? String(entry.grams) : '');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [moving, setMoving] = useState(false);
  const grams = parseNum(text);
  const canResize = !!entry.grams;
  const valid = Number.isFinite(grams) && grams > 0 && grams <= 5000;

  const run = async (fn: () => Promise<boolean>) => {
    setBusy(true);
    const ok = await fn();
    setBusy(false);
    if (!ok) onError();
    onClose();
  };

  return (
    <Sheet visible onClose={onClose} title={entry.name}>
      <View style={styles.sheetBody}>
        <Text variant="caption" tone="ink2">
          {t('nutrition.kcal', { n: Math.round(entry.kcal) })} ·{' '}
          {t('nutrition.macroShort', { p: Math.round(entry.protein), c: Math.round(entry.carbs), f: Math.round(entry.fat) })}
          {entry.source === 'ai' ? ` · ${t('nutrition.ai.estimate')}` : ''}
        </Text>
        {canResize ? (
          <>
            <TextField
              label={t('nutrition.edit.quantity')}
              value={text}
              onChangeText={(s) => setText(s.replace(/[^0-9.,]/g, '').slice(0, 6))}
              keyboardType="decimal-pad"
              inputMode="decimal"
            />
            <Button
              label={t('nutrition.edit.save')}
              disabled={!valid || grams === entry.grams}
              loading={busy}
              onPress={() => run(() => useNutrition.getState().setGrams(entry, grams))}
            />
          </>
        ) : null}
        {moving ? (
          <View>
            {MEALS.map((m) => (
              <SheetAction
                key={m}
                label={t(`nutrition.meals.${m}`)}
                selected={m === entry.meal}
                onPress={() => (m === entry.meal ? onClose() : run(() => useNutrition.getState().setMeal(entry, m)))}
              />
            ))}
          </View>
        ) : (
          <Button variant="secondary" label={t('nutrition.edit.move')} onPress={() => setMoving(true)} />
        )}
        {confirm ? (
          <Button
            variant="danger"
            label={t('nutrition.edit.removeConfirm')}
            loading={busy}
            onPress={() => run(() => useNutrition.getState().remove(entry))}
          />
        ) : (
          <Button variant="ghost" label={t('nutrition.edit.remove')} onPress={() => setConfirm(true)} />
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three, gap: Spacing.three },
  dayRow: { flexDirection: 'row', alignItems: 'center' },
  dayBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dayLabel: { flex: 1, textAlign: 'center' },
  summary: { gap: Spacing.three },
  kcalRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three },
  leftBox: { alignItems: 'flex-end' },
  inBox: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  zone: { position: 'absolute', top: 0, bottom: 0, opacity: 0.45 },
  bar: { height: 10, borderRadius: Radius.pill, overflow: 'hidden' },
  barThin: { height: 6, borderRadius: Radius.pill, overflow: 'hidden', marginTop: 4 },
  barFill: { height: '100%', borderRadius: Radius.pill },
  macros: { flexDirection: 'row', gap: Spacing.three },
  macro: { flex: 1, gap: 2 },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, paddingTop: 12, minHeight: 40 },
  missing: { gap: Spacing.two },
  missingBtns: { gap: Spacing.two },
  links: { flexDirection: 'row', gap: Spacing.two },
  link: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.md },
  mealCard: { gap: Spacing.two },
  mealHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  addBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  sheetBody: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  sheetNote: { gap: Spacing.two, padding: Spacing.three },
});
