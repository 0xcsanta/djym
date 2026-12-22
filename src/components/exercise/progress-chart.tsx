import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber } from '@/lib/workout-math';

export type ChartPoint = { date: Date; value: number };

type Props = {
  points: ChartPoint[];
  lang: string;
  /** description lue par le lecteur d'écran (le graphique lui-même est décoratif) */
  label: string;
};

const HEIGHT = 160;
const PAD = { top: 12, bottom: 12, left: 6 };
const LABEL_LINE = 16;

/** Courbe simple : une valeur par séance, de la plus ancienne à la plus récente. */
export function ProgressChart({ points, lang, label }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  // marge de 10 % pour que la courbe ne colle pas aux bords
  const span = max - min || Math.max(1, max * 0.1);
  const lo = min - span * 0.1;
  const hi = max + span * 0.1;
  const bounds = (max > min ? [max, min] : [max]).map((v) => ({ v, text: formatNumber(Math.round(v * 10) / 10, lang) }));
  // colonne réservée aux chiffres, pour que ni la grille ni la courbe ne passent dessus
  const gutter = Math.max(...bounds.map((b) => b.text.length)) * 7 + 14;
  const innerW = Math.max(1, width - PAD.left - gutter);
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * innerH;
  const fmtDate = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' });
  const last = points[points.length - 1];

  return (
    <View accessible accessibilityLabel={label}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.plot}>
        {width > 0 ? (
          <Svg width={width} height={HEIGHT}>
            {[0, 0.5, 1].map((f) => (
              <Line
                key={f}
                x1={PAD.left}
                x2={width - gutter}
                y1={PAD.top + f * innerH}
                y2={PAD.top + f * innerH}
                stroke={theme.line}
                strokeWidth={1}
              />
            ))}
            <Polyline
              points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')}
              fill="none"
              stroke={theme.primary}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {points.map((p, i) => (
              <Circle
                key={i}
                cx={x(i)}
                cy={y(p.value)}
                r={i === points.length - 1 ? 5 : 3}
                fill={i === points.length - 1 ? theme.primary : theme.surface}
                stroke={theme.primary}
                strokeWidth={2}
              />
            ))}
          </Svg>
        ) : null}
        {bounds.map((b) => (
          <Text key={b.v} variant="caption" tone="ink2" style={[styles.bound, { top: y(b.v) - LABEL_LINE / 2 }]}>
            {b.text}
          </Text>
        ))}
      </View>
      <View style={[styles.dates, { paddingRight: gutter - 6 }]}>
        <Text variant="caption" tone="ink2">
          {fmtDate.format(points[0].date)}
        </Text>
        <Text variant="caption" tone="ink2">
          {fmtDate.format(last.date)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { height: HEIGHT },
  bound: { position: 'absolute', right: 0, lineHeight: LABEL_LINE },
  dates: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.one },
});
