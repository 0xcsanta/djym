/**
 * Ce qu'on écrit sur l'image d'un rapport, une image par onglet.
 * Le poids, les mensurations et la force rapportée au poids du corps n'y vont jamais : l'image est faite pour être montrée.
 */
import type { TFunction } from 'i18next';

import { MacroColors } from '@/constants/theme';
import type { FoodData } from '@/hooks/use-food-report';
import type { useWeight } from '@/hooks/use-weight';
import type { BodyScene } from '@/lib/body-scene';
import { formatMinutes, type LoggedWorkout } from '@/lib/feed';
import { toHeat, type ZoneWork } from '@/lib/heat';
import type { ExerciseChange, Report } from '@/lib/report';
import type { CardBlock } from '@/lib/report-card';
import { calendarOf, REP_RANGES, type Details } from '@/lib/report-details';
import { formatNumber, formatRest } from '@/lib/workout-math';

type Base = {
  t: TFunction;
  lang: string;
  weight: ReturnType<typeof useWeight>;
  report: Report;
  details: Details;
  nameOf: (id: string) => string;
  setText: (c: ExerciseChange) => string;
  gainText: (c: ExerciseChange) => string;
};
type Tile = Extract<CardBlock, { type: 'tiles' }>['items'][number];

const RECORDS = 4;
const MUSCLES = 9;
const TOP = 6;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const percent = (part: number, whole: number) => `${Math.round((part / Math.max(1, whole)) * 100)} %`;
/** « +12 % » seulement si ça monte */
const rise = (now: number, before: number) => {
  const d = before > 0 ? Math.round((now / before - 1) * 100) : 0;
  return d > 0 ? `+${d} %` : undefined;
};

const recordRows = ({ t, report, nameOf, setText, gainText }: Base): CardBlock[] =>
  report.records.length
    ? [
        {
          type: 'rows',
          title: t('report.records'),
          items: report.records.slice(0, RECORDS).map((r) => ({ label: nameOf(r.exerciseId), hint: setText(r), value: gainText(r) })),
        },
      ]
    : [];

const topBars = ({ t, details, nameOf }: Base): CardBlock[] =>
  details.top.length
    ? [
        {
          type: 'bars',
          title: t('report.top'),
          items: details.top.slice(0, TOP).map((e) => ({
            label: nameOf(e.exerciseId),
            value: t('today.sets', { count: e.sets }),
            part: e.sets / details.top[0].sets,
          })),
        },
      ]
    : [];

export function summaryBlocks(o: Base & { list: LoggedWorkout[]; before: Details; goal: number; now: Date }): CardBlock[] {
  const { t, lang, weight, report, details, before, goal, now } = o;
  const { stats, period } = report;
  const letter = new Intl.DateTimeFormat(lang, { weekday: 'narrow' });
  const weeks = calendarOf(o.list, period, now);
  const items: Tile[] = [
    {
      value: String(stats.workouts),
      label: t('home.stats.workouts'),
      note: period.kind === 'week' && stats.workouts >= goal ? t('report.card.goal') : undefined,
      up: rise(stats.workouts, report.before.workouts),
    },
  ];
  if (stats.volume) items.push({ value: weight.short(stats.volume), label: t('home.stats.volume'), up: rise(stats.volume, report.before.volume) });
  items.push({
    value: formatMinutes(stats.minutes),
    label: t('home.stats.duration'),
    note: stats.workouts > 1 ? t('report.card.average', { value: formatMinutes(details.average) }) : undefined,
    up: rise(stats.minutes, report.before.minutes),
  });
  if (details.reps)
    items.push({
      value: formatNumber(details.reps, lang),
      label: capital(t('report.stats.reps')),
      note: t('today.sets', { count: stats.sets }),
      up: rise(details.reps, before.reps),
    });
  if (details.meters)
    items.push({ value: `${formatNumber(details.meters / 1000, lang, 2)} km`, label: capital(t('report.stats.distance')), up: rise(details.meters, before.meters) });
  if (details.gap) items.push({ value: formatRest(details.gap), label: capital(t('report.stats.gap')) });
  if (details.kcal) items.push({ value: `≈ ${formatNumber(details.kcal, lang)}`, label: capital(t('report.stats.kcal')) });
  items.push({
    value: String(details.exercises),
    label: capital(t('report.stats.exercises', { count: details.exercises })),
    note: report.firstTimes ? capital(t('report.stats.new', { count: report.firstTimes })) : undefined,
  });
  return [
    { type: 'tiles', items: items.slice(0, 6) },
    { type: 'calendar', letters: weeks[0].map((d) => letter.format(d.date)), weeks },
    ...(report.records.length ? recordRows(o) : topBars(o)),
  ];
}

export function muscleBlocks(o: Base & { work: ZoneWork[]; past: ZoneWork[]; scene: BodyScene | null }): CardBlock[] {
  const { t, lang, report, work, past, scene } = o;
  const before = new Map(past.map((w) => [w.zone, w.sets]));
  const fmt = (n: number) => formatNumber(n, lang, 1);
  return [
    { type: 'body', heat: toHeat(work), scene },
    {
      type: 'bars',
      title: t(`report.${report.period.kind}.muscles`),
      items: work.slice(0, MUSCLES).map((w) => {
        const more = Math.round((w.sets - (before.get(w.zone) ?? 0)) * 10) / 10;
        return { label: t(`coach.zones.${w.zone}`), value: fmt(w.sets), part: w.sets / work[0].sets, up: past.length && more > 0 ? `+${fmt(more)}` : undefined };
      }),
    },
  ];
}

export function strengthBlocks(o: Base & { up: number; compared: number }): CardBlock[] {
  const { t, weight, report, details, nameOf } = o;
  const items: Tile[] = [];
  // « 0 record » n'a rien à faire sur une image qu'on montre
  if (report.records.length) items.push({ value: String(report.records.length), label: capital(t('report.stats.records', { count: report.records.length })) });
  if (o.compared) items.push({ value: t('report.stats.of', { n: o.up, total: o.compared }), label: capital(t('report.stats.up')) });
  if (details.heaviest)
    items.push({
      value: weight.text(details.heaviest.set.weight_kg ?? 0),
      label: capital(t('report.stats.heaviest')),
      note: nameOf(details.heaviest.exerciseId),
    });
  if (report.stats.sets)
    items.push({
      value: formatNumber(report.stats.sets, o.lang),
      label: t('home.weekMetrics.sets'),
      note: details.kinds.failure ? capital(t('report.kinds.failure', { count: details.kinds.failure })) : undefined,
    });
  const ranged = REP_RANGES.reduce((a, r) => a + details.ranges[r], 0);
  const ranges: CardBlock[] = ranged
    ? [
        {
          type: 'columns',
          title: t('report.card.ranges'),
          items: REP_RANGES.map((r) => ({ value: percent(details.ranges[r], ranged), label: `${t(`report.ranges.${r}`)}, ${t(`report.ranges.${r}Reps`)}` })),
        },
      ]
    : [];
  return [{ type: 'tiles', items }, ...recordRows(o), ...ranges, ...topBars(o)];
}

export function foodBlocks({ t, lang, data }: { t: TFunction; lang: string; data: FoodData }): CardBlock[] {
  const { food, target, days } = data;
  const fmt = (n: number) => formatNumber(Math.round(n), lang);
  const of = (n: number, all: number) => t('report.stats.of', { n, total: all });
  const date = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, options).format(new Date(`${day}T12:00:00`));
  const items: Tile[] = [
    { value: t('nutrition.kcal', { n: fmt(food.average.kcal) }), label: capital(t('report.food.perDay')) },
    { value: of(food.logged, days.length), label: capital(t('report.food.logged')) },
  ];
  if (target)
    items.push(
      { value: of(food.inRange, food.counted), label: capital(t('report.food.inRange')) },
      { value: of(food.enoughProtein, food.counted), label: capital(t('report.food.enoughProtein')) },
    );
  const all = food.meals.reduce((a, m) => a + m.kcal, 0);
  const month = days.length > 7;
  return [
    { type: 'tiles', items },
    {
      type: 'kcal',
      title: t('report.card.kcal'),
      band: target,
      days: food.days.map((d, i) => ({
        kcal: d.totals?.kcal ?? null,
        label: !month ? date(d.day, { weekday: 'narrow' }) : i === 0 || i === days.length - 1 ? date(d.day, { day: 'numeric', month: 'short' }) : '',
      })),
    },
    {
      type: 'bars',
      title: t('report.card.macros'),
      items: (['protein', 'carbs', 'fat'] as const).map((k) => ({
        label: t(`nutrition.macros.${k}`),
        value: `${fmt(food.average[k])}${target ? ` / ${target[k]}` : ''} g`,
        part: target ? food.average[k] / Math.max(1, target[k]) : (food.average[k] * (k === 'fat' ? 9 : 4)) / Math.max(1, food.average.kcal),
        color: MacroColors[k],
      })),
    },
    {
      type: 'columns',
      title: t('report.card.meals'),
      items: food.meals.filter((m) => m.kcal > 0).map((m) => ({ value: percent(m.kcal, all), label: t(`nutrition.meals.${m.meal}`) })),
    },
  ];
}
