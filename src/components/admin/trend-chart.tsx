import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const HEIGHT = 230;
const LEFT = 34;
const RIGHT = 14;
const TOP = 46; // place de la bulle
const TIP = 150;

/** Graduations entières : 0, puis 3 à 5 paliers ronds. */
function ticks(max: number): number[] {
  const raw = Math.max(1, max / 4);
  const ten = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((k) => k * ten).find((s) => s >= raw && Number.isInteger(s)) ?? Math.ceil(raw));
  const count = Math.max(max > 0 ? 1 : 4, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

type Props = { points: { label: string; value: number }[]; name: string };

/** Courbe d'une seule série ; passer la souris ou toucher montre la valeur du jour. */
export function TrendChart({ points, name }: Props) {
  const { i18n } = useTranslation();
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState(points.length - 1);
  const number = (n: number) => new Intl.NumberFormat(i18n.language, { notation: n >= 10000 ? 'compact' : 'standard' }).format(n);

  const scale = ticks(Math.max(0, ...points.map((p) => p.value)));
  const top = scale[scale.length - 1];
  const step = (width - LEFT - RIGHT) / Math.max(1, points.length - 1);
  const x = (i: number) => LEFT + i * step;
  const y = (v: number) => TOP + (HEIGHT - TOP - 8) * (1 - v / top);
  // tangentes horizontales : la courbe est douce sans jamais dépasser les vraies valeurs
  const line = points.map((p, i) => (i ? `C${x(i) - step / 2},${y(points[i - 1].value)} ${x(i) - step / 2},${y(p.value)} ${x(i)},${y(p.value)}` : `M${x(0)},${y(p.value)}`)).join('');
  const every = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(width / 72))));
  const shown = points[at];

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.box} accessibilityLabel={name}>
      {width > 0 && shown ? (
        <>
          <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="trend" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={theme.primary} stopOpacity={0.5} />
                <Stop offset="1" stopColor={theme.primary} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {scale.map((v) => (
              <Line key={v} x1={LEFT} x2={width - RIGHT} y1={y(v)} y2={y(v)} stroke={theme.line} strokeWidth={1} />
            ))}
            <Path d={`${line}L${x(points.length - 1)},${y(0)}L${LEFT},${y(0)}Z`} fill="url(#trend)" />
            <Line x1={x(at)} x2={x(at)} y1={TOP - 8} y2={y(0)} stroke={theme.ink2} strokeWidth={1} strokeDasharray="4 4" />
            <Path d={line} stroke={theme.active} strokeWidth={2} fill="none" strokeLinecap="round" />
            <Circle cx={x(at)} cy={y(shown.value)} r={5} fill={theme.active} stroke={theme.bg} strokeWidth={2} />
          </Svg>
          {scale.map((v) => (
            <Text key={v} variant="caption" tone="ink2" style={[styles.tick, { top: y(v) - 9 }]}>
              {number(v)}
            </Text>
          ))}
          {points.map((p, i) =>
            (points.length - 1 - i) % every === 0 ? (
              <Text
                key={p.label}
                variant="caption"
                tone={i === at ? 'ink' : 'ink2'}
                numberOfLines={1}
                style={[styles.day, i === points.length - 1 ? styles.last : i === 0 ? { left: LEFT, textAlign: 'left' } : { left: x(i) - 35 }]}>
                {p.label}
              </Text>
            ) : null,
          )}
          <View
            pointerEvents="none"
            accessibilityLiveRegion="polite"
            style={[
              styles.tip,
              { left: Math.min(Math.max(x(at) - TIP / 2, 0), width - TIP), backgroundColor: theme.surface2 },
            ]}>
            <Text variant="caption" tone="ink2" numberOfLines={1}>
              {shown.label}
            </Text>
            <Text variant="caption" style={styles.tipValue}>
              {number(shown.value)}
            </Text>
          </View>
          {points.map((p, i) => (
            <Pressable
              key={p.label}
              onHoverIn={() => setAt(i)}
              onFocus={() => setAt(i)}
              onPress={() => setAt(i)}
              accessibilityRole="button"
              accessibilityLabel={`${p.label}, ${number(p.value)}`}
              style={[styles.hit, { left: x(i) - step / 2, width: step }]}
            />
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: HEIGHT + 24, overflow: 'hidden' },
  tick: { position: 'absolute', left: 0, width: LEFT - 10, textAlign: 'right', fontSize: 12 },
  day: { position: 'absolute', top: HEIGHT + 2, width: 70, textAlign: 'center', fontSize: 12 },
  last: { right: 0, textAlign: 'right' },
  hit: { position: 'absolute', top: 0, height: HEIGHT },
  tip: {
    position: 'absolute',
    top: 0,
    width: TIP,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tipValue: { fontFamily: Fonts.semibold },
});
