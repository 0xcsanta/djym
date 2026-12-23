import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { HealthConsentCard } from '@/components/health/health-consent-card';
import { AddFoodSheet } from '@/components/nutrition/add-food-sheet';
import { FastingTile } from '@/components/nutrition/fasting-tile';
import { FoodArt } from '@/components/nutrition/food-art';
import { PlannedMeals } from '@/components/nutrition/planned-meals';
import { SupplementsCard } from '@/components/nutrition/supplements-card';
import { Button } from '@/components/ui/button';
import { GymArt } from '@/components/ui/gym-art';
import { IconButton, Page } from '@/components/ui/page';
import { PictureChoice, PictureChoices } from '@/components/ui/picture-choice';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Tile, Tiles } from '@/components/ui/tiles';
import { Fonts, PagePadding, Radius, Spacing, TouchTarget } from '@/constants/theme';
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
import { formatNumber } from '@/lib/workout-math';

const DAY_MS = 24 * 3600 * 1000;
/** On peut remonter 7 jours en arrière (comme la base l'accepte pour les compléments). */
const MAX_BACK = 7;

const dayFromOffset = (offset: number) => localDay(new Date(Date.now() - offset * DAY_MS));

/** Journal alimentaire du jour : objectif, macros, repas, ajout par recherche, code-barres ou photo (IA). */
export default function NutritionScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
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

  const missing = !target && account;
  const fmt = (n: number) => formatNumber(Math.round(n), i18n.language);
  const hero = !target
    ? { value: totals.kcal, label: t('nutrition.kcalEaten') }
    : status === 'over'
      ? { value: totals.kcal - target.high, label: t('nutrition.kcalOver') }
      : status === 'in'
        ? { value: totals.kcal, label: t('nutrition.kcalIn') }
        : { value: target.kcal - totals.kcal, label: t('nutrition.kcalLeft') };

  return (
    <>
      <Page refreshing={refreshing} onRefresh={consented ? refresh : undefined}>
        {!account ? (
          <ActivityIndicator color={theme.ink2} />
        ) : !consented ? (
          <>
            <Text variant="display" accessibilityRole="header">
              {t('nutrition.title')}
            </Text>
            <HealthConsentCard userId={userId} />
          </>
        ) : (
          <>
            <View style={styles.dayRow}>
              <IconButton icon="chevron-back" size={24} label={t('nutrition.prevDay')} disabled={offset >= MAX_BACK} onPress={() => goTo(offset + 1)} />
              <Text variant="title" style={styles.dayLabel} accessibilityRole="header">
                {dayLabel}
              </Text>
              <IconButton icon="chevron-forward" size={24} label={t('nutrition.nextDay')} disabled={offset === 0} onPress={() => goTo(offset - 1)} />
            </View>

            <View style={styles.summary}>
              <View style={styles.kcalRow}>
                <View style={styles.flex}>
                  <Text variant="hero" tone={status === 'over' ? 'danger' : status === 'in' ? 'okText' : 'ink'}>
                    {fmt(hero.value)}
                  </Text>
                  <Text tone="ink2">{hero.label}</Text>
                </View>
                <Pressable
                  onPress={() => setGoalOpen(true)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t('nutrition.goals.title')}
                  style={({ pressed }) => [styles.goal, { backgroundColor: theme.surface2, opacity: pressed ? 0.7 : 1 }]}>
                  <Ionicons name="options-outline" size={17} color={theme.accentText} />
                  <Text variant="label" style={styles.goalText}>
                    {t('nutrition.goals.short')}
                  </Text>
                </Pressable>
              </View>
              {target ? <RangeBar kcal={totals.kcal} target={target} /> : null}
              <View style={styles.macros}>
                {(['protein', 'carbs', 'fat'] as const).map((k) => (
                  <View key={k} style={styles.macro}>
                    <Text variant="bodyStrong" numberOfLines={1}>
                      {Math.round(totals[k])}
                      <Text variant="caption" tone="ink2">
                        {target ? ` / ${target[k]} g` : ' g'}
                      </Text>
                    </Text>
                    {target ? <Bar value={totals[k]} max={target[k]} color={MACRO_COLORS[k]} /> : null}
                    <Text variant="caption" tone="ink2">
                      {t(`nutrition.macros.${k}`)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {missing ? (
              <View style={styles.missing}>
                <Text variant="label" tone="ink2">
                  {t('nutrition.goals.missing')}
                </Text>
                {!account.heightCm || !account.birthYear ? (
                  <Button variant="secondary" label={t('nutrition.goals.complete')} onPress={() => router.push('/onboarding?edit=1')} />
                ) : null}
                {!weight ? <Button variant="secondary" label={t('nutrition.goals.addWeight')} onPress={() => router.push('/body')} /> : null}
              </View>
            ) : null}

            {notice ? (
              <Text variant="label" tone={notice.error ? 'danger' : 'okText'} accessibilityLiveRegion="polite">
                {notice.text}
              </Text>
            ) : null}

            <View style={styles.meals}>
              {MEALS.map((m) => {
                const list = byMeal[m];
                const name = t(`nutrition.meals.${m}`);
                return (
                  <View key={m} style={[styles.meal, { backgroundColor: theme.surface }]}>
                    <Pressable
                      onPress={() => setAdding(m)}
                      accessibilityRole="button"
                      accessibilityLabel={t('nutrition.addTo', { meal: name })}
                      style={({ pressed }) => [styles.mealHead, pressed && { opacity: 0.6 }]}>
                      <FoodArt name={m} size={52} />
                      <View style={styles.flex}>
                        <Text variant="heading">{name}</Text>
                        {list.length ? (
                          <Text variant="label" tone="ink2">
                            {t('nutrition.kcal', { n: fmt(sum(list).kcal) })}
                          </Text>
                        ) : null}
                      </View>
                      <View style={[styles.plus, { backgroundColor: theme.primary }]}>
                        <Ionicons name="add" size={24} color={theme.onPrimary} />
                      </View>
                    </Pressable>
                    {list.map((e) => (
                      <Pressable
                        key={e.id}
                        onPress={() => setEditing(e)}
                        accessibilityRole="button"
                        style={({ pressed }) => [styles.entry, { borderTopColor: theme.line }, pressed && { opacity: 0.6 }]}>
                        <Text style={styles.flex} numberOfLines={2}>
                          {e.name}
                          {e.grams ? (
                            <Text variant="label" tone="ink2">
                              {'  '}
                              {t('nutrition.grams', { n: Math.round(e.grams) })}
                            </Text>
                          ) : null}
                        </Text>
                        <Text tone="ink2">{fmt(e.kcal)}</Text>
                      </Pressable>
                    ))}
                    {userId ? <PlannedMeals userId={userId} day={day} meal={m} onNotice={(text, error) => setNotice({ text, error })} /> : null}
                  </View>
                );
              })}
              {userId && offset === 0 ? <SupplementsCard userId={userId} onError={(text) => setNotice({ text, error: true })} /> : null}
            </View>

            <Tiles>
              <Tile label={t('nutrition.plan.title')} figure={<FoodArt name="plan" size={48} />} onPress={() => router.push('/meal-plan')} />
              <Tile label={t('nutrition.shopping.title')} figure={<FoodArt name="shopping" size={48} />} onPress={() => router.push('/shopping-list')} />
              {userId ? <FastingTile userId={userId} birthYear={account.birthYear} heightCm={account.heightCm} weightKg={weight} /> : null}
            </Tiles>
          </>
        )}
      </Page>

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
        {target ? (
          <Text tone="ink2" style={styles.sheetTop}>
            {t('nutrition.goals.day', { eaten: fmt(totals.kcal), low: fmt(target.low), high: fmt(target.high) })}
          </Text>
        ) : null}
        <PictureChoices inset>
          {NUTRITION_GOALS.map((g) => (
            <PictureChoice
              key={g}
              figure={<GymArt name={g} size={72} />}
              label={t(`nutrition.goals.${g}`)}
              hint={t(`nutrition.goals.${g}Hint`)}
              selected={g === goal}
              onPress={() => {
                useNutrition.getState().setGoal(g);
                setGoalOpen(false);
              }}
            />
          ))}
        </PictureChoices>
        <View style={styles.sheetNote}>
          <Text variant="caption" tone="ink2">
            {[
              age !== null && age < 18 ? t('nutrition.goals.minor') : null,
              t('nutrition.goals.margin', { n: KCAL_MARGIN }),
              t('nutrition.goals.how', { p: goal === 'lose' ? 2 : 1.6 }),
              t('nutrition.disclaimer'),
            ]
              .filter(Boolean)
              .join(' ')}
          </Text>
        </View>
      </Sheet>
    </>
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
        <View>
          <Text tone="ink2">
            {t('nutrition.kcal', { n: Math.round(entry.kcal) })}, {t('nutrition.macroShort', { p: Math.round(entry.protein), c: Math.round(entry.carbs), f: Math.round(entry.fat) })}
          </Text>
          {entry.source === 'ai' ? (
            <Text variant="caption" tone="ink2">
              {t('nutrition.ai.estimate')}
            </Text>
          ) : null}
        </View>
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
          <Button variant="ghost" label={t('nutrition.edit.move')} onPress={() => setMoving(true)} />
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
  dayRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -10 },
  dayLabel: { flex: 1, textAlign: 'center' },
  summary: { gap: Spacing.three },
  kcalRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, paddingHorizontal: 13, borderRadius: Radius.pill },
  goalText: { fontFamily: Fonts.semibold },
  zone: { position: 'absolute', top: 0, bottom: 0, opacity: 0.45 },
  bar: { height: 10, borderRadius: Radius.pill, overflow: 'hidden' },
  barThin: { height: 4, borderRadius: Radius.pill, overflow: 'hidden', marginVertical: 5 },
  barFill: { height: '100%', borderRadius: Radius.pill },
  macros: { flexDirection: 'row', gap: Spacing.three },
  macro: { flex: 1 },
  missing: { gap: Spacing.two },
  meals: { gap: 10 },
  meal: { borderRadius: Radius.lg, paddingHorizontal: 14 },
  mealHead: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76 },
  plus: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TouchTarget, borderTopWidth: 1, paddingVertical: 6 },
  sheetTop: { paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  sheetBody: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
  sheetNote: { padding: PagePadding },
});
