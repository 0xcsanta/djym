import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProgressChart } from '@/components/exercise/progress-chart';
import { FoodArt } from '@/components/nutrition/food-art';
import { Section } from '@/components/progress/insights';
import { KcalChart } from '@/components/report/kcal-chart';
import { Shares, Stats, type Stat } from '@/components/report/parts';
import { Button } from '@/components/ui/button';
import { Row, Rows } from '@/components/ui/list';
import { Text } from '@/components/ui/text';
import { MacroColors, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import type { Measurement, MeasureField } from '@/lib/body';
import type { FoodData } from '@/hooks/use-food-report';
import { addDays } from '@/lib/feed';
import { periodAt, type Period } from '@/lib/report';
import { bodyChanges } from '@/lib/report-health';
import { localDay } from '@/lib/supplements';
import { toUnit } from '@/lib/units';
import { formatNumber } from '@/lib/workout-math';

type Props = {
  /** undefined pendant la lecture, null si elle a échoué */
  data: FoodData | null | undefined;
  period: Period;
  /** toutes les mesures, la plus récente d'abord ; undefined pendant la lecture, null si elle a échoué */
  measurements: Measurement[] | null | undefined;
  /** relit les repas et les mesures */
  onRetry: () => void;
};

/** périodes montrées sur la courbe du poids */
const WEIGHT_PERIODS = { week: 7, month: 5 } as const;

/** Repas, compléments, poids et mensurations de la période. */
export function NutritionTab({ data, period, measurements, onRetry }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const theme = useTheme();
  const router = useRouter();
  const weight = useWeight();
  if (data === undefined || measurements === undefined) return <ActivityIndicator color={theme.ink2} style={styles.loader} />;
  if (!data || !measurements)
    return (
      <>
        <Text tone="ink2">{t('report.food.offline')}</Text>
        <Button variant="secondary" label={t('home.retry')} onPress={onRetry} />
      </>
    );

  const { food, before, target, days, today } = data;
  const from = localDay(period.start);
  const to = localDay(addDays(period.end, -1));
  const fmt = (n: number) => formatNumber(Math.round(n), lang);
  const kcal = (n: number) => t('nutrition.kcal', { n: fmt(n) });

  const intakes = data.intakes
    .map((s) => {
      // un complément ajouté en cours de route ne compte que depuis ce jour-là
      const possible = days.filter((d) => d >= s.since || s.days.includes(d)).length;
      return { ...s, done: s.days.length, possible };
    })
    .filter((s) => s.possible > 0);
  const changes = bodyChanges(measurements, from, to);
  const chartFrom = localDay(periodAt(period.kind, period.start, -WEIGHT_PERIODS[period.kind]).start);
  const points = measurements
    .filter((m) => m.weight_kg !== null && m.measured_on >= chartFrom && m.measured_on <= to)
    .map((m) => ({ date: new Date(`${m.measured_on}T12:00:00`), value: toUnit(m.weight_kg as number, weight.unit) }))
    .reverse();

  const stats: Stat[] = [{ art: 'history', value: t('report.stats.of', { n: food.logged, total: days.length }), label: t('report.food.logged') }];
  if (target)
    stats.push(
      { art: 'target', value: t('report.stats.of', { n: food.inRange, total: food.counted }), label: t('report.food.inRange') },
      { art: 'gain', value: t('report.stats.of', { n: food.enoughProtein, total: food.counted }), label: t('report.food.enoughProtein') },
    );
  if (food.training !== null && food.rest !== null)
    stats.push({ art: 'exercises', value: fmt(food.training), label: t('report.food.training'), change: t('report.food.rest', { kcal: fmt(food.rest) }) });

  const diff = before.counted ? Math.round(food.average.kcal - before.average.kcal) : 0;
  const mealTotal = food.meals.reduce((a, m) => a + m.kcal, 0);
  const show = (f: MeasureField, v: number) => (f === 'weight_kg' ? weight.text(v, 1) : f === 'body_fat_pct' ? `${formatNumber(v, lang, 1)} %` : weight.length(v));
  const date = (day: string) => new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long' }).format(new Date(`${day}T12:00:00`));

  return (
    <>
      {food.logged ? (
        <>
          <View>
            <Text variant="hero" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
              {kcal(food.average.kcal)}
            </Text>
            <Text tone="ink2">
              {t('report.food.perDay')}
              {diff ? `, ${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))} ${t(`report.${period.kind}.vs`)}` : ''}
            </Text>
          </View>
          <KcalChart days={food.days} target={target} today={today} lang={lang} />
          <Text variant="caption" tone="ink2">
            {[
              target ? t('report.food.band', { low: fmt(target.low), high: fmt(target.high) }) : null,
              food.skippedToday ? t('report.food.skipped') : null,
              food.logged < days.length ? t('report.food.onlyLogged') : null,
            ]
              .filter(Boolean)
              .join(' ')}
          </Text>

          <Section title={t('report.food.macros')}>
            <Shares
              items={(['protein', 'carbs', 'fat'] as const).map((k) => ({
                key: k,
                label: t(`nutrition.macros.${k}`),
                value: `${fmt(food.average[k])}${target ? ` / ${target[k]}` : ''} g`,
                part: target ? food.average[k] / Math.max(1, target[k]) : (food.average[k] * (k === 'fat' ? 9 : 4)) / Math.max(1, food.average.kcal),
                color: MacroColors[k],
              }))}
            />
          </Section>

          <Section title={t('report.stats.title')}>
            <Stats items={stats} />
          </Section>

          <Section title={t('report.food.meals')}>
            <Shares
              items={food.meals.map(({ meal, kcal: k }) => ({
                key: meal,
                figure: <FoodArt name={meal} size={40} />,
                label: t(`nutrition.meals.${meal}`),
                value: kcal(k),
                part: mealTotal ? k / mealTotal : 0,
              }))}
            />
          </Section>

          {food.top.length ? (
            <Section title={t('report.food.top')}>
              <Rows last>
                {food.top.map((f) => (
                  <Row key={f.name} label={f.name} value={t('report.food.days', { count: f.count })} />
                ))}
              </Rows>
            </Section>
          ) : null}
        </>
      ) : (
        <View style={styles.empty}>
          <FoodArt name="lunch" size={72} />
          <Text variant="title">{t('report.food.none')}</Text>
          <Text tone="ink2">{t('report.food.noneHint')}</Text>
          {days.includes(today) ? <Button variant="secondary" label={t('report.food.start')} onPress={() => router.push('/nutrition')} /> : null}
        </View>
      )}

      {intakes.length ? (
        <Section title={t('supplements.title')}>
          <Shares
            items={intakes.map((s) => ({
              key: s.id,
              label: s.kind === 'custom' ? (s.name ?? t('supplements.custom')) : t(`supplements.kinds.${s.kind}`),
              value: t('report.food.taken', { count: s.possible, done: s.done }),
              part: s.done / s.possible,
              color: theme.ok,
            }))}
          />
        </Section>
      ) : null}

      <Section title={t('report.body.title')} hint={changes.length ? undefined : t('report.body.none')}>
        {points.length > 1 ? <ProgressChart points={points} lang={lang} label={t('body.fields.weight_kg', { unit: weight.unit })} /> : null}
        <Rows last>
          {changes.map((c) => (
            <Row
              key={c.field}
              label={t(`body.short.${c.field}`)}
              hint={
                c.change === null
                  ? date(c.day)
                  : Math.abs(c.change) < 0.05
                    ? t('report.body.same', { date: date(c.since ?? c.day) })
                    : t('report.body.change', { change: `${c.change > 0 ? '+' : '−'}${show(c.field, Math.abs(c.change))}`, date: date(c.since ?? c.day) })
              }
              value={show(c.field, c.value)}
              valueTone="ink"
            />
          ))}
          <Row label={t('report.body.open')} tone="accentText" onPress={() => router.push('/body')} />
        </Rows>
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: Spacing.five },
  empty: { gap: Spacing.two, alignItems: 'flex-start' },
});
