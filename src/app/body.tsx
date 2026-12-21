import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ProgressChart } from '@/components/exercise/progress-chart';
import { HealthConsentCard } from '@/components/health/health-consent-card';
import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Fonts, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import {
  addMeasurement,
  deleteMeasurement,
  fetchMeasurements,
  MEASURE_FIELDS,
  type Measurement,
  type MeasureField,
} from '@/lib/body';
import { formatNumber, parseNumber } from '@/lib/workout-math';

const LIMITS: Record<MeasureField, [number, number]> = {
  weight_kg: [20, 400],
  body_fat_pct: [1, 80],
  waist_cm: [30, 250],
  chest_cm: [40, 250],
  arm_cm: [10, 100],
  thigh_cm: [20, 150],
};

/** Date locale au format AAAA-MM-JJ (colonne date de la base). */
function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function BodyScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  // mensurations = données de santé : il faut l'accord explicite pour en ajouter
  const consented = !!account?.healthConsentAt;
  const lang = i18n.language;
  const [items, setItems] = useState<Measurement[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [field, setField] = useState<MeasureField>('weight_kg');
  const [addOpen, setAddOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<Measurement | null>(null);

  useEffect(() => {
    void fetchMeasurements().then((list) => {
      if (list) setItems(list);
      else setFailed(true);
    });
  }, []);

  const available = useMemo(
    () => MEASURE_FIELDS.filter((f) => (items ?? []).some((m) => m[f] !== null)),
    [items],
  );
  const current: MeasureField = available.includes(field) ? field : (available[0] ?? 'weight_kg');
  const points = useMemo(
    () =>
      (items ?? [])
        .filter((m) => m[current] !== null)
        .slice(0, 60)
        .map((m) => ({ date: new Date(`${m.measured_on}T12:00:00`), value: m[current] as number }))
        .reverse(),
    [items, current],
  );

  const dateFmt = new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  const unit = (f: MeasureField) => (f === 'weight_kg' ? 'kg' : f === 'body_fat_pct' ? '%' : 'cm');

  const remove = async (m: Measurement) => {
    setMenuFor(null);
    if (await deleteMeasurement(m.id)) setItems((list) => (list ?? []).filter((x) => x.id !== m.id));
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two, backgroundColor: theme.surface, borderBottomColor: theme.line }]}>
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('body.back')}
            style={styles.headerBtn}>
            <Ionicons name="chevron-back" size={26} color={theme.accentText} />
          </Pressable>
          <Text variant="bodyStrong" style={styles.headerTitle} accessibilityRole="header">
            {t('body.title')}
          </Text>
          <Pressable
            onPress={() => setAddOpen(true)} disabled={!consented}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('body.add')}
            style={[styles.headerBtn, styles.headerRight]}>
            <Ionicons name="add" size={28} color={theme.accentText} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        {account?.loaded && !consented ? <HealthConsentCard userId={userId} /> : null}
        {items === null ? (
          failed ? (
            <Text tone="ink2">{t('body.loadError')}</Text>
          ) : (
            <ActivityIndicator color={theme.ink2} style={styles.loader} />
          )
        ) : !items.length ? (
          <View style={[styles.empty, { borderColor: theme.line }]}>
            <Ionicons name="body-outline" size={30} color={theme.ink2} />
            <Text tone="ink2" style={styles.center}>
              {t('body.empty')}
            </Text>
            <Button label={t('body.add')} onPress={() => setAddOpen(true)} disabled={!consented} />
          </View>
        ) : (
          <>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Text variant="heading">{t('body.chart')}</Text>
              {available.length > 1 ? (
                <View style={styles.chips}>
                  {available.map((f) => {
                    const on = f === current;
                    return (
                      <Pressable
                        key={f}
                        onPress={() => setField(f)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        style={[styles.chip, { backgroundColor: on ? theme.ink : theme.surface2 }]}>
                        <Text variant="label" style={{ color: on ? theme.bg : theme.ink2, fontFamily: Fonts.semibold }}>
                          {t(`body.short.${f}`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
              {points.length >= 2 ? (
                <ProgressChart points={points} lang={lang} label={t(`body.fields.${current}`)} />
              ) : (
                <Text tone="ink2">{t('body.fewPoints')}</Text>
              )}
            </View>

            <Text variant="heading" accessibilityRole="header">
              {t('body.history')}
            </Text>
            {items.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => setMenuFor(m)}
                accessibilityRole="button"
                style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                <Text variant="bodyStrong" style={styles.capitalize}>
                  {dateFmt.format(new Date(`${m.measured_on}T12:00:00`))}
                </Text>
                <View style={styles.values}>
                  {MEASURE_FIELDS.filter((f) => m[f] !== null).map((f) => (
                    <View key={f} style={[styles.value, { backgroundColor: theme.surface2 }]}>
                      <Text variant="caption" tone="ink2">
                        {t(`body.short.${f}`)}
                      </Text>
                      <Text variant="bodyStrong">
                        {formatNumber(m[f] as number, lang, 1)} {unit(f)}
                      </Text>
                    </View>
                  ))}
                </View>
              </Pressable>
            ))}
          </>
        )}
        <Text variant="caption" tone="ink2">
          {t('body.healthNote')}
        </Text>
      </ScrollView>

      {addOpen && userId ? (
        <AddSheet
          userId={userId}
          onClose={() => setAddOpen(false)}
          onAdded={(m) => {
            setItems((list) =>
              [...(list ?? []), m].sort((a, b) => b.measured_on.localeCompare(a.measured_on)),
            );
            setAddOpen(false);
          }}
        />
      ) : null}

      <Sheet visible={!!menuFor} onClose={() => setMenuFor(null)}>
        <SheetAction label={t('body.delete')} icon="trash-outline" danger onPress={() => menuFor && remove(menuFor)} />
      </Sheet>
    </View>
  );
}

function AddSheet({ userId, onClose, onAdded }: { userId: string; onClose: () => void; onAdded: (m: Measurement) => void }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [day, setDay] = useState(() => new Date());
  const [values, setValues] = useState<Partial<Record<MeasureField, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const isToday = isoDay(day) === isoDay(new Date());

  const shift = (d: number) =>
    setDay((x) => {
      const n = new Date(x);
      n.setDate(n.getDate() + d);
      return n > new Date() ? x : n;
    });

  const save = async () => {
    const parsed: Partial<Record<MeasureField, number | null>> = {};
    for (const f of MEASURE_FIELDS) {
      const v = parseNumber(values[f]);
      if (v === null) {
        parsed[f] = null;
        continue;
      }
      const [lo, hi] = LIMITS[f];
      if (v < lo || v > hi) {
        setError(`${t(`body.fields.${f}`)} : ${lo}–${hi}`);
        return;
      }
      parsed[f] = Math.round(v * 10) / 10;
    }
    if (MEASURE_FIELDS.every((f) => parsed[f] === null)) {
      setError(t('body.needOne'));
      return;
    }
    setSaving(true);
    setError(null);
    const m = await addMeasurement(userId, {
      measured_on: isoDay(day),
      weight_kg: parsed.weight_kg ?? null,
      body_fat_pct: parsed.body_fat_pct ?? null,
      waist_cm: parsed.waist_cm ?? null,
      chest_cm: parsed.chest_cm ?? null,
      arm_cm: parsed.arm_cm ?? null,
      thigh_cm: parsed.thigh_cm ?? null,
      notes: null,
    });
    setSaving(false);
    if (m) onAdded(m);
    else setError(t('body.saveError'));
  };

  return (
    <Sheet visible onClose={onClose} title={t('body.addTitle')}>
      <View style={styles.form}>
        <View style={styles.dateRow}>
          <Pressable onPress={() => shift(-1)} accessibilityRole="button" accessibilityLabel={t('body.prevDay')} style={[styles.dayBtn, { backgroundColor: theme.surface2 }]}>
            <Ionicons name="chevron-back" size={20} color={theme.ink} />
          </Pressable>
          <Text variant="bodyStrong" style={[styles.flex, styles.center, styles.capitalize]}>
            {isToday
              ? t('body.today')
              : new Intl.DateTimeFormat(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' }).format(day)}
          </Text>
          <Pressable
            onPress={() => shift(1)}
            disabled={isToday}
            accessibilityRole="button"
            accessibilityLabel={t('body.nextDay')}
            style={[styles.dayBtn, { backgroundColor: theme.surface2, opacity: isToday ? 0.4 : 1 }]}>
            <Ionicons name="chevron-forward" size={20} color={theme.ink} />
          </Pressable>
        </View>
        <Text variant="caption" tone="ink2">
          {t('body.optional')}
        </Text>
        {MEASURE_FIELDS.map((f) => (
          <View key={f} style={styles.fieldRow}>
            <Text variant="label" style={styles.flex}>
              {t(`body.fields.${f}`)}
            </Text>
            <TextInput
              value={values[f] ?? ''}
              onChangeText={(v) => setValues((x) => ({ ...x, [f]: v.replace(/[^0-9.,]/g, '').slice(0, 6) }))}
              placeholder="–"
              placeholderTextColor={theme.ink2}
              keyboardType="decimal-pad"
              inputMode="decimal"
              accessibilityLabel={t(`body.fields.${f}`)}
              style={[styles.input, { backgroundColor: theme.input, color: theme.ink }]}
            />
          </View>
        ))}
        {error ? (
          <Text tone="danger" variant="label" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <Button label={t('body.save')} onPress={save} loading={saving} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  capitalize: { textTransform: 'capitalize' },
  header: { borderBottomWidth: 1 },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget + 8,
    paddingHorizontal: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  headerBtn: { width: 56, minHeight: TouchTarget, justifyContent: 'center' },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { flex: 1, textAlign: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.three, gap: Spacing.three },
  loader: { marginTop: Spacing.five },
  empty: { alignItems: 'center', gap: Spacing.three, padding: Spacing.four, borderWidth: 1, borderStyle: 'dashed', borderRadius: Radius.lg },
  card: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 32, paddingHorizontal: 12, borderRadius: Radius.pill, justifyContent: 'center' },
  values: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  value: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.sm },
  form: { paddingHorizontal: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.two },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dayBtn: { width: TouchTarget, height: TouchTarget, borderRadius: TouchTarget / 2, alignItems: 'center', justifyContent: 'center' },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  input: { width: 96, height: 44, borderRadius: Radius.sm, textAlign: 'center', fontFamily: Fonts.displayBold, fontSize: 17 },
});
