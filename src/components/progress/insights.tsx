import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { GymArt, type GymArtName } from '@/components/ui/gym-art';
import { Grow, PressScale } from '@/components/ui/motion';
import { Text } from '@/components/ui/text';
import { Fonts, GymColors, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { FAMILIES, type Day, type Family, type Trend } from '@/lib/progress-stats';
import { formatNumber } from '@/lib/workout-math';

/** Partie de la page : un titre, une phrase si le titre ne suffit pas, puis le contenu. */
export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { borderTopColor: theme.line }]}>
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {hint ? (
          <Text variant="label" tone="ink2">
            {hint}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Trois chiffres à lire d'un coup d'œil. Pas de fond : ce ne sont pas des boutons. */
export function Figures({ items }: { items: { art: GymArtName; value: string; label: string }[] }) {
  return (
    <View style={styles.figures}>
      {items.map((it) => (
        <View key={it.art} style={styles.figure} accessible accessibilityLabel={`${it.value} ${it.label}`}>
          <GymArt name={it.art} size={46} />
          <Text variant="number" numberOfLines={1} adjustsFontSizeToFit style={styles.center}>
            {it.value}
          </Text>
          <Text variant="caption" tone="ink2" style={styles.center}>
            {it.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Une case par jour : plus la séance était longue, plus la case est claire. */
export function ActivityGrid({ weeks, lang }: { weeks: Day[][]; lang: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const max = Math.max(1, ...weeks.flat().map((d) => d.sets));
  const letter = new Intl.DateTimeFormat(lang, { weekday: 'narrow' });
  const short = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' });
  const count = weeks.flat().filter((d) => d.sets > 0).length;
  return (
    <View accessible accessibilityLabel={t('progress.regular.label', { count })}>
      <View style={styles.grid}>
        <View style={styles.days}>
          {weeks[0].map((d) => (
            <Text key={d.date.getDay()} variant="caption" tone="ink2" style={styles.day}>
              {letter.format(d.date)}
            </Text>
          ))}
        </View>
        {weeks.map((week) => (
          <View key={week[0].date.getTime()} style={styles.week}>
            {week.map((d) => (
              <View
                key={d.date.getTime()}
                style={[
                  styles.cell,
                  { backgroundColor: d.sets ? theme.primary : theme.surface2, opacity: d.sets ? 0.45 + 0.55 * (d.sets / max) : d.future ? 0.35 : 1 },
                ]}
              />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.dates}>
        <Text variant="caption" tone="ink2">
          {short.format(weeks[0][0].date)}
        </Text>
        <Text variant="caption" tone="ink2">
          {t('progress.thisWeek')}
        </Text>
      </View>
    </View>
  );
}

const FAMILY_COLOR: Record<Family, string> = {
  push: GymColors.orange,
  pull: GymColors.blue,
  legs: GymColors.green,
  core: GymColors.yellow,
};

/** Poussée, tirage, jambes, tronc : une ligne chacun, à la même échelle. */
export function FamilyBars({ split }: { split: Record<Family, number> }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const max = Math.max(...FAMILIES.map((f) => split[f]));
  return (
    <View style={styles.families}>
      {FAMILIES.map((f, i) => (
        <View key={f} style={styles.family} accessible accessibilityLabel={`${t(`progress.balance.${f}`)} ${split[f]} %`}>
          <Text variant="label" style={styles.familyName} numberOfLines={1}>
            {t(`progress.balance.${f}`)}
          </Text>
          <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
            <Grow axis="width" value={split[f] / max} delay={i * 60} style={[styles.fill, { backgroundColor: FAMILY_COLOR[f] }]} />
          </View>
          <Text variant="label" style={styles.percent}>
            {split[f]} %
          </Text>
        </View>
      ))}
    </View>
  );
}

const SPARK = { w: 84, h: 34, pad: 5 };

/** Un exercice : son nom, la courbe de ses séances, sa force estimée et ce qui a changé. */
export function TrendRow({ trend, name, lang, onPress }: { trend: Trend; name: string; lang: string; onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { values, change } = trend;
  const lo = Math.min(...values);
  const span = Math.max(...values) - lo || 1;
  const x = (i: number) => SPARK.pad + (i / (values.length - 1)) * (SPARK.w - SPARK.pad * 2);
  const y = (v: number) => SPARK.h - SPARK.pad - ((v - lo) / span) * (SPARK.h - SPARK.pad * 2);
  const last = values.length - 1;
  const color = change > 0 ? theme.okText : theme.ink2;
  return (
    <PressScale onPress={onPress} accessibilityRole="button" style={styles.trend}>
      <Text style={styles.flex} numberOfLines={2}>
        {name}
      </Text>
      <Svg width={SPARK.w} height={SPARK.h}>
        <Polyline
          points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx={x(last)} cy={y(values[last])} r={4} fill={color} />
      </Svg>
      <View style={styles.trendValue}>
        <Text style={styles.strong}>{formatNumber(Math.round(values[last]), lang)} kg</Text>
        <Text variant="caption" tone={change > 0 ? 'okText' : 'ink2'}>
          {change > 0 ? `+${change} %` : change < 0 ? `−${-change} %` : t('progress.strength.same')}
        </Text>
      </View>
    </PressScale>
  );
}

/** Tuile large : le dessin à gauche, le nom et l'état à droite. Deux par rangée. */
export function WideTile({
  art,
  label,
  hint,
  hintTone = 'ink2',
  onPress,
}: {
  art: GymArtName;
  label: string;
  hint?: string;
  hintTone?: 'ink2' | 'okText' | 'accentText';
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <PressScale onPress={onPress} accessibilityRole="button" style={[styles.wide, { backgroundColor: theme.surface2 }]}>
      <GymArt name={art} size={42} />
      <View style={styles.flex}>
        <Text variant="label" style={styles.strong} numberOfLines={2}>
          {label}
        </Text>
        {hint ? (
          <Text variant="caption" tone={hintTone} numberOfLines={2}>
            {hint}
          </Text>
        ) : null}
      </View>
    </PressScale>
  );
}

export function WideTiles({ children }: { children: ReactNode }) {
  return <View style={styles.wides}>{children}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  strong: { fontFamily: Fonts.semibold },
  section: { gap: Spacing.three, paddingTop: 22, marginTop: Spacing.two, borderTopWidth: 1 },
  head: { gap: 2 },
  figures: { flexDirection: 'row', gap: Spacing.two },
  figure: { flex: 1, minWidth: 0, alignItems: 'center', gap: 4 },
  grid: { flexDirection: 'row', gap: 5 },
  days: { width: 16, gap: 5 },
  day: { height: 24, lineHeight: 24, textAlign: 'center' },
  week: { flex: 1, gap: 5 },
  cell: { height: 24, borderRadius: 7 },
  dates: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6, paddingLeft: 21 },
  families: { gap: 12 },
  family: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  familyName: { width: 78 },
  track: { flex: 1, height: 14, borderRadius: 7, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 7 },
  percent: { width: 42, textAlign: 'right', fontFamily: Fonts.semibold },
  trend: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TouchTarget + 10 },
  trendValue: { width: 68, alignItems: 'flex-end' },
  wides: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  wide: { flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: Radius.lg, padding: 12, minHeight: 74 },
});
