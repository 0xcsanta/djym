import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  values: number[];
  labels: string[];
  /** texte de la valeur mise en avant (dernier point) */
  lastLabel: string;
  /** description pour le lecteur d'écran */
  label: string;
};

const HEIGHT = 150;
const PAD = { top: 26, bottom: 8, left: 8, right: 8 };

/** Courbe lissée avec aire dégradée, le dernier point mis en avant. */
export function AreaChart({ values, labels, lastLabel, label }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const max = Math.max(...values, 0) || 1;
  const innerW = Math.max(1, width - PAD.left - PAD.right);
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const pts = values.map((v, i) => ({
    x: PAD.left + (values.length === 1 ? innerW / 2 : (i / (values.length - 1)) * innerW),
    y: PAD.top + (1 - v / max) * innerH,
  }));

  // courbe de Bézier passant par chaque point (lissage simple, sans dépasser les extrêmes)
  let line = '';
  pts.forEach((p, i) => {
    if (i === 0) {
      line = `M ${p.x} ${p.y}`;
      return;
    }
    const prev = pts[i - 1];
    const mx = (prev.x + p.x) / 2;
    line += ` C ${mx} ${prev.y}, ${mx} ${p.y}, ${p.x} ${p.y}`;
  });
  const bottom = PAD.top + innerH;
  const area = pts.length ? `${line} L ${pts[pts.length - 1].x} ${bottom} L ${pts[0].x} ${bottom} Z` : '';
  const last = pts[pts.length - 1];

  return (
    <View accessible accessibilityLabel={label}>
      <View style={styles.plot} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && pts.length ? (
          <Svg width={width} height={HEIGHT}>
            <Defs>
              <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={theme.primary} stopOpacity={0.35} />
                <Stop offset="1" stopColor={theme.primary} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {[0, 0.5, 1].map((f) => (
              <Line
                key={f}
                x1={PAD.left}
                x2={width - PAD.right}
                y1={PAD.top + f * innerH}
                y2={PAD.top + f * innerH}
                stroke={theme.line}
                strokeDasharray="3 5"
              />
            ))}
            <Path d={area} fill="url(#fill)" />
            <Path d={line} fill="none" stroke={theme.primary} strokeWidth={3} strokeLinecap="round" />
            <Circle cx={last.x} cy={last.y} r={9} fill={theme.primary} opacity={0.25} />
            <Circle cx={last.x} cy={last.y} r={5} fill={theme.primary} stroke={theme.surface} strokeWidth={2} />
          </Svg>
        ) : null}
        {width > 0 && last ? (
          <View
            style={[
              styles.bubble,
              { backgroundColor: theme.primary, left: Math.min(width - 72, Math.max(0, last.x - 36)), top: Math.max(0, last.y - 30) },
            ]}>
            <Text variant="caption" numberOfLines={1} style={{ color: theme.onPrimary }}>
              {lastLabel}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.labels}>
        {labels.map((l, i) => (
          <Text key={i} variant="caption" tone="ink2" style={styles.label} numberOfLines={1}>
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { height: HEIGHT },
  bubble: { position: 'absolute', width: 72, alignItems: 'center', borderRadius: 999, paddingVertical: 2 },
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 11, flex: 1, textAlign: 'center' },
});
