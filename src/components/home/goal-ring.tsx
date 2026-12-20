import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { done: number; goal: number; caption: string; size?: number };

/** Anneau de progression : séances faites sur l'objectif de la semaine. */
export function GoalRing({ done, goal, caption, size = 140 }: Props) {
  const theme = useTheme();
  const stroke = 12;
  // marge pour que la lueur ne soit pas coupée
  const r = (size - stroke - 14) / 2;
  const c = 2 * Math.PI * r;
  const ratio = Math.min(1, goal > 0 ? done / goal : 0);
  const reached = done >= goal;
  const color = reached ? theme.ok : theme.primary;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.glassLine} strokeWidth={stroke} fill="none" />
        {/* lueur : deux arcs plus larges et transparents sous l'arc principal */}
        {ratio > 0
          ? [stroke + 14, stroke + 6].map((w, i) => (
              <Circle
                key={w}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={color}
                strokeOpacity={i === 0 ? 0.1 : 0.22}
                strokeWidth={w}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${c * ratio} ${c}`}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            ))
          : null}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * ratio} ${c}`}
          // départ en haut de l'anneau
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={[styles.value, { color: theme.ink }]}>
          {done}
          <Text style={[styles.goal, { color: theme.ink2 }]}>/{goal}</Text>
        </Text>
        <Text variant="caption" tone="ink2">
          {caption}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  value: { fontFamily: Fonts.display, fontSize: 40, lineHeight: 44 },
  goal: { fontFamily: Fonts.displayBold, fontSize: 20 },
});
