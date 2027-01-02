import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProgressChart } from '@/components/exercise/progress-chart';
import { HealthConsentCard } from '@/components/health/health-consent-card';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { StepperNav } from '@/components/ui/stepper-nav';
import { TextTabs } from '@/components/ui/tabs';
import { SwipeToDelete } from '@/components/ui/swipe-to-delete';
import { Text } from '@/components/ui/text';
import { Fonts, PagePadding, Radius, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { addMeasurement, deleteMeasurement, fetchLatestWeight, fetchMeasurements, MEASURE_FIELDS, type Measurement, type MeasureField } from '@/lib/body';
import { useBodyCache } from '@/lib/body-cache';
import { fromLength, fromUnit, lengthUnit, toLength, toUnit, type WeightUnit } from '@/lib/units';
import { formatNumber, parseNumber } from '@/lib/workout-math';

const PAGE = 8;

const LIMITS: Record<MeasureField, [number, number]> = {
  weight_kg: [20, 400],
  body_fat_pct: [1, 80],
  waist_cm: [30, 250],
  chest_cm: [40, 250],
  arm_cm: [10, 100],
  thigh_cm: [20, 150],
};

/** Valeur enregistrée -> valeur à montrer, dans l'unité choisie. */
const shownValue = (f: MeasureField, v: number, unit: WeightUnit): number =>
  f === 'weight_kg' ? toUnit(v, unit) : f === 'body_fat_pct' ? v : toLength(v, unit);
const unitOf = (f: MeasureField, unit: WeightUnit): string => (f === 'weight_kg' ? unit : f === 'body_fat_pct' ? '%' : lengthUnit(unit));

/** Date locale au format AAAA-MM-JJ (colonne date de la base). */
function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function BodyScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const weight = useWeight();
  const back = useBack('/progress');
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  // mensurations = données de santé : il faut l'accord explicite pour en ajouter
  const consented = !!account?.healthConsentAt;
  const lang = i18n.language;
  // les dernières connues tout de suite, puis celles du serveur
  const items = useBodyCache((s) => (userId && s.userId === userId ? s.items : null));
  const [failed, setFailed] = useState(false);
  const [field, setField] = useState<MeasureField>('weight_kg');
  const [addOpen, setAddOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [menuFor, setMenuFor] = useState<Measurement | null>(null);

  useEffect(() => {
    if (userId) void fetchMeasurements(userId).then((list) => setFailed(!list));
  }, [userId]);
  const keep = (list: Measurement[]) => {
    if (!userId) return;
    useBodyCache.getState().saveItems(userId, list);
    void fetchLatestWeight(userId);
  };

  const available = useMemo(() => MEASURE_FIELDS.filter((f) => (items ?? []).some((m) => m[f] !== null)), [items]);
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
  const show = (f: MeasureField, v: number) => 
    f === 'weight_kg' ? weight.text(v, 1) : f === 'body_fat_pct' ? `${formatNumber(v, lang, 1)} %` : weight.length(v);

  const remove = async (m: Measurement) => {
    setMenuFor(null);
    const ok = await deleteMeasurement(m.id);
    if (ok) keep((items ?? []).filter((x) => x.id !== m.id));
    return ok;
  };

  const latest = points[points.length - 1];
  const first = points[0];
  const diff = latest && points.length > 1 ? Math.round((latest.value - first.value) * 100) / 100 : null;
  const shortDate = (d: Date) => new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long' }).format(d);

  return (
    <>
      <Page
        title={t('body.title')}
        onBack={back}
        footer={consented ? <Button label={t('body.add')} onPress={() => setAddOpen(true)} /> : undefined}>
        {account?.loaded && !consented ? <HealthConsentCard userId={userId} /> : null}
        {failed ? <Text tone="ink2">{t('body.loadError')}</Text> : null}
        {items === null ? (
          failed ? null : (
            <ActivityIndicator color={theme.ink2} style={styles.loader} />
          )
        ) : !items.length ? (
          consented ? (
            <Text tone="ink2">{t('body.empty')}</Text>
          ) : null
        ) : (
          <>
            {available.length > 1 ? (
              <TextTabs items={available.map((f) => ({ key: f, label: t(`body.short.${f}`) }))} value={current} onChange={setField} />
            ) : null}
            {latest ? (
              <View>
                <Text variant="hero">
                  {show(current, latest.value)}
                </Text>
                <Text tone="ink2">
                  {diff === null
                    ? shortDate(latest.date)
                    : t('body.since', {
                        change: `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${show(current, Math.abs(diff))}`,
                        date: shortDate(first.date),
                      })}
                </Text>
              </View>
            ) : null}
            {points.length >= 2 ? (
              <ProgressChart
                points={points.map((p) => ({ ...p, value: shownValue(current, p.value, weight.unit) }))}
                lang={lang}
                label={t(`body.fields.${current}`, { unit: unitOf(current, weight.unit) })}
              />
            ) : null}

            <Rows title={t('body.history')}>
              {items.slice(0, shown).map((m) => (
                <SwipeToDelete key={m.id} kind="measure" name={dateFmt.format(new Date(`${m.measured_on}T12:00:00`))} onDelete={() => remove(m)}>
                  <Row
                    label={dateFmt.format(new Date(`${m.measured_on}T12:00:00`))}
                    hint={MEASURE_FIELDS.filter((f) => m[f] !== null)
                      .map((f) => `${t(`body.short.${f}`)} ${show(f, m[f] as number)}`)
                      .join(', ')}
                    trailing={<Ionicons name="ellipsis-horizontal" size={20} color={theme.ink2} />}
                    onPress={() => setMenuFor(m)}
                  />
                </SwipeToDelete>
              ))}
              {items.length > shown ? (
                <Row label={t('exercises.detail.showMore')} tone="accentText" trailing={null} onPress={() => setShown((n) => n + PAGE)} />
              ) : null}
            </Rows>
          </>
        )}
      </Page>

      {addOpen && userId ? (
        <AddSheet
          userId={userId}
          onClose={() => setAddOpen(false)}
          onAdded={(m) => {
            keep([m, ...(items ?? [])].sort((a, b) => b.measured_on.localeCompare(a.measured_on)));
            setAddOpen(false);
          }}
        />
      ) : null}

      <Sheet visible={!!menuFor} onClose={() => setMenuFor(null)}>
        <SheetAction label={t('body.delete')} icon="trash-outline" danger onPress={() => menuFor && remove(menuFor)} />
      </Sheet>
    </>
  );
}

function AddSheet({ userId, onClose, onAdded }: { userId: string; onClose: () => void; onAdded: (m: Measurement) => void }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { unit } = useWeight();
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
      const typed = parseNumber(values[f]);
      if (typed === null) {
        parsed[f] = null;
        continue;
      }
      const tenth = Math.round(typed * 10) / 10;
      const v = f === 'body_fat_pct' ? tenth : f === 'weight_kg' ? (unit === 'lb' ? fromUnit(typed, unit) : tenth) : fromLength(typed, unit);
      const [lo, hi] = LIMITS[f];
      if (v < lo || v > hi) {
        const [min, max] = [lo, hi].map((x) => formatNumber(shownValue(f, x, unit), i18n.language, 0));
        setError(`${t(`body.fields.${f}`, { unit: unitOf(f, unit) })} : ${min}–${max}`);
        return;
      }
      parsed[f] = v;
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
        <StepperNav
          title={
            isToday
              ? t('body.today')
              : new Intl.DateTimeFormat(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' }).format(day)
          }
          previous={{ label: t('body.prevDay'), onPress: () => shift(-1) }}
          next={{ label: t('body.nextDay'), onPress: () => shift(1), disabled: isToday }}
        />
        {MEASURE_FIELDS.map((f) => (
          <View key={f} style={styles.fieldRow}>
            <Text variant="label" style={styles.flex}>
              {t(`body.fields.${f}`, { unit: unitOf(f, unit) })}
            </Text>
            <TextInput
              value={values[f] ?? ''}
              onChangeText={(v) => setValues((x) => ({ ...x, [f]: v.replace(/[^0-9.,]/g, '').slice(0, 6) }))}
              placeholder="–"
              placeholderTextColor={theme.ink2}
              keyboardType="decimal-pad"
              inputMode="decimal"
              accessibilityLabel={t(`body.fields.${f}`, { unit: unitOf(f, unit) })}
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
  loader: { marginTop: Spacing.five },
  form: { paddingHorizontal: PagePadding, gap: Spacing.two, paddingBottom: Spacing.two },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  input: { width: 104, height: 46, borderRadius: Radius.md, textAlign: 'center', fontFamily: Fonts.displayBold, fontSize: 18 },
});
